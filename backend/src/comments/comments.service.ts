import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { CreateCommentDto, UpdateCommentDto } from "./dto/comment.dto";
import { NotificationsService } from "@/notifications/notifications.service";
import { EventsGateway } from "@/events/events.gateway";
import { PaginationDto, PaginatedResult } from "@/common/dto/pagination.dto";

@Injectable()
export class CommentsService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
    private eventsGateway: EventsGateway
  ) {}

  async findByTask(
    taskId: string,
    pagination: PaginationDto
  ): Promise<PaginatedResult<any>> {
    const { page = 1, limit = 20 } = pagination;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.comment.findMany({
        where: {
          taskId,
          parentId: null, // Only get top-level comments
        },
        skip,
        take: limit,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
          replies: {
            include: {
              author: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatar: true,
                },
              },
            },
            orderBy: {
              createdAt: "asc",
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      this.prisma.comment.count({ where: { taskId, parentId: null } }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async create(dto: CreateCommentDto, authorId: string) {
    // Check if task exists
    const task = await this.prisma.task.findUnique({
      where: { id: dto.taskId },
      include: {
        creator: true,
        assignee: true,
      },
    });

    if (!task) {
      throw new NotFoundException("Task not found");
    }

    // Create comment
    const comment = await this.prisma.comment.create({
      data: {
        content: dto.content,
        taskId: dto.taskId,
        authorId,
        parentId: dto.parentId,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
    });

    // Extract mentions (@username)
    const mentions = this.extractMentions(dto.content);

    // Get users to notify (task creator, assignee, mentioned users)
    const usersToNotify = new Set<string>();
    if (task.creatorId !== authorId) usersToNotify.add(task.creatorId);
    if (task.assigneeId && task.assigneeId !== authorId)
      usersToNotify.add(task.assigneeId);

    // Notify about the comment
    const author = await this.prisma.user.findUnique({
      where: { id: authorId },
      select: { name: true },
    });

    await this.notificationsService.notifyTaskComment(
      dto.taskId,
      Array.from(usersToNotify),
      task.title,
      author?.name || "Someone"
    );

    // Handle mentions
    if (mentions.length > 0) {
      const mentionedUsers = await this.prisma.user.findMany({
        where: {
          email: { in: mentions },
        },
      });

      for (const mentionedUser of mentionedUsers) {
        if (mentionedUser.id !== authorId) {
          await this.notificationsService.notifyMention(
            mentionedUser.id,
            dto.taskId,
            task.title,
            author?.name || "Someone"
          );
        }
      }
    }

    // Map author to user for frontend compatibility
    const mappedComment = {
      ...comment,
      user: comment.author,
      userId: comment.authorId,
    };

    // Emit real-time event
    console.log("[WebSocket] Emitting comment:added event to all clients");
    this.eventsGateway.emitToAll("comment:added", mappedComment);

    return mappedComment;
  }

  async update(id: string, dto: UpdateCommentDto, userId: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id },
    });

    if (!comment) {
      throw new NotFoundException("Comment not found");
    }

    if (comment.authorId !== userId) {
      throw new ForbiddenException("You can only edit your own comments");
    }

    return this.prisma.comment.update({
      where: { id },
      data: dto,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
    });
  }

  async remove(id: string, userId: string, userRole: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id },
    });

    if (!comment) {
      throw new NotFoundException("Comment not found");
    }

    // Only author or ADMIN can delete
    const canDelete = comment.authorId === userId || userRole === "ADMIN";

    if (!canDelete) {
      throw new ForbiddenException(
        "You don't have permission to delete this comment"
      );
    }

    await this.prisma.comment.delete({
      where: { id },
    });

    return { message: "Comment deleted successfully" };
  }

  private extractMentions(content: string): string[] {
    const mentionRegex = /@(\S+@\S+\.\S+)/g;
    const matches = content.match(mentionRegex);
    if (!matches) return [];

    return matches.map((mention) => mention.substring(1)); // Remove @ symbol
  }
}
