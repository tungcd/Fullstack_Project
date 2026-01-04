import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import {
  CreateProjectDto,
  UpdateProjectDto,
  AddProjectMemberDto,
} from "./dto/project.dto";

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string, userRole: string) {
    // ADMIN and MANAGER can see all projects
    // Others can only see projects they own or are members of
    if (userRole === "ADMIN" || userRole === "MANAGER") {
      return this.prisma.project.findMany({
        include: {
          owner: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatar: true,
                },
              },
            },
          },
          _count: {
            select: {
              tasks: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    }

    return this.prisma.project.findMany({
      where: {
        OR: [{ ownerId: userId }, { members: { some: { userId } } }],
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
              },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async findOne(id: string, userId: string, userRole: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
              },
            },
          },
        },
        tasks: {
          include: {
            assignee: {
              select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
              },
            },
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException("Project not found");
    }

    // Check access
    const isOwner = project.ownerId === userId;
    const isMember = project.members.some((m) => m.userId === userId);
    const isAdminOrManager = userRole === "ADMIN" || userRole === "MANAGER";

    if (!isOwner && !isMember && !isAdminOrManager) {
      throw new ForbiddenException("You don't have access to this project");
    }

    return project;
  }

  async create(dto: CreateProjectDto, ownerId: string) {
    return this.prisma.project.create({
      data: {
        name: dto.name,
        description: dto.description,
        status: dto.status || "PLANNING",
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        ownerId,
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        members: true,
      },
    });
  }

  async update(
    id: string,
    dto: UpdateProjectDto,
    userId: string,
    userRole: string
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException("Project not found");
    }

    // Only owner or ADMIN can update
    const canUpdate = project.ownerId === userId || userRole === "ADMIN";

    if (!canUpdate) {
      throw new ForbiddenException(
        "You don't have permission to update this project"
      );
    }

    return this.prisma.project.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        status: dto.status,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
              },
            },
          },
        },
      },
    });
  }

  async remove(id: string, userId: string, userRole: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException("Project not found");
    }

    // Only owner or ADMIN can delete
    const canDelete = project.ownerId === userId || userRole === "ADMIN";

    if (!canDelete) {
      throw new ForbiddenException(
        "You don't have permission to delete this project"
      );
    }

    await this.prisma.project.delete({
      where: { id },
    });

    return { message: "Project deleted successfully" };
  }

  async addMember(
    projectId: string,
    dto: AddProjectMemberDto,
    userId: string,
    userRole: string
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException("Project not found");
    }

    // Only owner or ADMIN can add members
    const canAddMember = project.ownerId === userId || userRole === "ADMIN";

    if (!canAddMember) {
      throw new ForbiddenException("You don't have permission to add members");
    }

    // Check if user is already a member
    const existingMember = await this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: dto.userId,
        },
      },
    });

    if (existingMember) {
      throw new ConflictException("User is already a member of this project");
    }

    return this.prisma.projectMember.create({
      data: {
        projectId,
        userId: dto.userId,
        role: dto.role || "CONTRIBUTOR",
      },
      include: {
        user: {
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

  async removeMember(
    projectId: string,
    memberId: string,
    userId: string,
    userRole: string
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException("Project not found");
    }

    // Only owner or ADMIN can remove members
    const canRemoveMember = project.ownerId === userId || userRole === "ADMIN";

    if (!canRemoveMember) {
      throw new ForbiddenException(
        "You don't have permission to remove members"
      );
    }

    const member = await this.prisma.projectMember.findFirst({
      where: {
        id: memberId,
        projectId,
      },
    });

    if (!member) {
      throw new NotFoundException("Member not found");
    }

    await this.prisma.projectMember.delete({
      where: { id: memberId },
    });

    return { message: "Member removed successfully" };
  }
}
