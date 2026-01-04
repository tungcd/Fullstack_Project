import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { CreateTaskDto, UpdateTaskDto, FilterTaskDto } from "./dto/task.dto";
import { PaginationDto, PaginatedResult } from "@/common/dto/pagination.dto";
import { ActivityLogService } from "@/activity-log/activity-log.service";

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    private activityLog: ActivityLogService
  ) {}

  async findAll(
    filters: FilterTaskDto,
    pagination: PaginationDto
  ): Promise<PaginatedResult<any>> {
    const { page = 1, limit = 10 } = pagination;
    const skip = (page - 1) * limit;

    const where: any = {};

    // Search in title and description
    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: "insensitive" } },
        { description: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    if (filters.status) where.status = filters.status;
    if (filters.priority) where.priority = filters.priority;
    if (filters.projectId) where.projectId = filters.projectId;
    if (filters.assigneeId) where.assigneeId = filters.assigneeId;
    if (filters.creatorId) where.creatorId = filters.creatorId;

    // Date range filter
    if (filters.dueDateFrom || filters.dueDateTo) {
      where.dueDate = {};
      if (filters.dueDateFrom) {
        where.dueDate.gte = new Date(filters.dueDateFrom);
      }
      if (filters.dueDateTo) {
        where.dueDate.lte = new Date(filters.dueDateTo);
      }
    }

    const [data, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        include: {
          creator: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
          project: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      this.prisma.task.count({ where }),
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

  async findOne(id: string) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException("Task not found");
    }

    return task;
  }

  async create(dto: CreateTaskDto, creatorId: string) {
    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status || "TODO",
        priority: dto.priority || "MEDIUM",
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        projectId: dto.projectId,
        assigneeId: dto.assigneeId,
        creatorId,
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Log activity
    await this.activityLog.logTaskCreated(creatorId, task.id, task.title);

    return task;
  }

  async update(
    id: string,
    dto: UpdateTaskDto,
    userId: string,
    userRole: string
  ) {
    const task = await this.prisma.task.findUnique({
      where: { id },
    });

    if (!task) {
      throw new NotFoundException("Task not found");
    }

    // Only creator, assignee, or ADMIN/MANAGER can update
    const canUpdate =
      task.creatorId === userId ||
      task.assigneeId === userId ||
      userRole === "ADMIN" ||
      userRole === "MANAGER";

    if (!canUpdate) {
      throw new ForbiddenException(
        "You don't have permission to update this task"
      );
    }

    const oldTask = { ...task };

    const updatedTask = await this.prisma.task.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        projectId: dto.projectId,
        assigneeId: dto.assigneeId,
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Log task update activity
    await this.activityLog.logTaskUpdated(
      userId,
      updatedTask.id,
      updatedTask.title,
      dto
    );

    // Log status change if status was updated
    if (dto.status && oldTask.status !== dto.status) {
      await this.activityLog.logTaskStatusChanged(
        userId,
        updatedTask.id,
        updatedTask.title,
        oldTask.status,
        dto.status
      );
    }

    // Log assignment if assignee changed
    if (dto.assigneeId && oldTask.assigneeId !== dto.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: dto.assigneeId },
        select: { name: true },
      });
      if (assignee) {
        await this.activityLog.logTaskAssigned(
          userId,
          updatedTask.id,
          updatedTask.title,
          assignee.name
        );
      }
    }

    // return updatedTask;
    // }

    // Log assignment if assignee changed
    if (dto.assigneeId && oldTask.assigneeId !== dto.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: dto.assigneeId },
        select: { name: true },
      });
      if (assignee) {
        await this.activityLog.logTaskAssigned(
          userId,
          updatedTask.id,
          updatedTask.title,
          assignee.name
        );
      }
    }

    return updatedTask;
  }

  async remove(id: string, userId: string, userRole: string) {
    const task = await this.prisma.task.findUnique({
      where: { id },
    });

    if (!task) {
      throw new NotFoundException("Task not found");
    }

    // Only creator or ADMIN can delete
    const canDelete = task.creatorId === userId || userRole === "ADMIN";

    if (!canDelete) {
      throw new ForbiddenException(
        "You don't have permission to delete this task"
      );
    }

    const taskTitle = task.title;

    await this.prisma.task.delete({
      where: { id },
    });

    // Log task deletion activity
    await this.activityLog.logTaskDeleted(userId, id, taskTitle);

    return { message: "Task deleted successfully" };
  }
}
