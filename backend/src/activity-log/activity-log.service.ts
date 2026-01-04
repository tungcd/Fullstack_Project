import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";

export enum ActivityAction {
  CREATED = "CREATED",
  UPDATED = "UPDATED",
  DELETED = "DELETED",
  ASSIGNED = "ASSIGNED",
  COMMENTED = "COMMENTED",
  STATUS_CHANGED = "STATUS_CHANGED",
}

@Injectable()
export class ActivityLogService {
  constructor(private prisma: PrismaService) {}

  async log(
    userId: string,
    action: ActivityAction,
    entityType: string,
    entityId: string,
    description: string,
    taskId?: string,
    metadata?: any
  ) {
    return this.prisma.activityLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        description,
        taskId,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });
  }

  async findByTask(taskId: string) {
    return this.prisma.activityLog.findMany({
      where: { taskId },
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
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async findByUser(userId: string, limit = 50) {
    return this.prisma.activityLog.findMany({
      where: { userId },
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
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
    });
  }

  async findRecent(limit = 100) {
    return this.prisma.activityLog.findMany({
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
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
    });
  }

  // Helper methods for specific activities
  async logTaskCreated(userId: string, taskId: string, taskTitle: string) {
    return this.log(
      userId,
      ActivityAction.CREATED,
      "task",
      taskId,
      `Created task: ${taskTitle}`,
      taskId
    );
  }

  async logTaskUpdated(
    userId: string,
    taskId: string,
    taskTitle: string,
    changes: any
  ) {
    return this.log(
      userId,
      ActivityAction.UPDATED,
      "task",
      taskId,
      `Updated task: ${taskTitle}`,
      taskId,
      { changes }
    );
  }

  async logTaskDeleted(userId: string, taskId: string, taskTitle: string) {
    return this.log(
      userId,
      ActivityAction.DELETED,
      "task",
      taskId,
      `Deleted task: ${taskTitle}`,
      taskId
    );
  }

  async logTaskAssigned(
    userId: string,
    taskId: string,
    taskTitle: string,
    assigneeName: string
  ) {
    return this.log(
      userId,
      ActivityAction.ASSIGNED,
      "task",
      taskId,
      `Assigned task "${taskTitle}" to ${assigneeName}`,
      taskId
    );
  }

  async logTaskStatusChanged(
    userId: string,
    taskId: string,
    taskTitle: string,
    oldStatus: string,
    newStatus: string
  ) {
    return this.log(
      userId,
      ActivityAction.STATUS_CHANGED,
      "task",
      taskId,
      `Changed status of "${taskTitle}" from ${oldStatus} to ${newStatus}`,
      taskId,
      { oldStatus, newStatus }
    );
  }

  async logComment(userId: string, taskId: string, taskTitle: string) {
    return this.log(
      userId,
      ActivityAction.COMMENTED,
      "task",
      taskId,
      `Commented on task: ${taskTitle}`,
      taskId
    );
  }
}
