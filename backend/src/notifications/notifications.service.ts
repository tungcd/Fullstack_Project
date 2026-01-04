import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { EventsGateway } from "@/events/events.gateway";

export enum NotificationType {
  TASK_ASSIGNED = "TASK_ASSIGNED",
  TASK_UPDATED = "TASK_UPDATED",
  TASK_COMMENT = "TASK_COMMENT",
  PROJECT_INVITE = "PROJECT_INVITE",
  MENTION = "MENTION",
}

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private eventsGateway: EventsGateway
  ) {}

  async create(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    taskId?: string,
    projectId?: string
  ) {
    const notification = await this.prisma.notification.create({
      data: {
        userId,
        type,
        title,
        message,
        taskId,
        projectId,
      },
    });

    // Send real-time notification
    this.eventsGateway.emitToUser(userId, "notification:new", notification);

    return notification;
  }

  async findAll(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        read: true,
        createdAt: true,
        taskId: true,
        projectId: true,
      },
    });
  }

  async getUnreadCount(userId: string) {
    return this.prisma.notification.count({
      where: {
        userId,
        read: false,
      },
    });
  }

  async markAsRead(id: string, userId: string) {
    return this.prisma.notification.update({
      where: {
        id,
        userId, // Ensure user owns the notification
      },
      data: { read: true },
    });
  }

  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: {
        userId,
        read: false,
      },
      data: { read: true },
    });
  }

  async deleteNotification(id: string, userId: string) {
    return this.prisma.notification.delete({
      where: {
        id,
        userId,
      },
    });
  }

  // Helper methods for specific notification types
  async notifyTaskAssigned(
    taskId: string,
    assigneeId: string,
    taskTitle: string
  ) {
    return this.create(
      assigneeId,
      NotificationType.TASK_ASSIGNED,
      "New Task Assigned",
      `You have been assigned to task: ${taskTitle}`,
      taskId
    );
  }

  async notifyTaskUpdated(
    taskId: string,
    userIds: string[],
    taskTitle: string
  ) {
    const promises = userIds.map((userId) =>
      this.create(
        userId,
        NotificationType.TASK_UPDATED,
        "Task Updated",
        `Task "${taskTitle}" has been updated`,
        taskId
      )
    );
    return Promise.all(promises);
  }

  async notifyTaskComment(
    taskId: string,
    userIds: string[],
    taskTitle: string,
    commenterName: string
  ) {
    const promises = userIds.map((userId) =>
      this.create(
        userId,
        NotificationType.TASK_COMMENT,
        "New Comment",
        `${commenterName} commented on task: ${taskTitle}`,
        taskId
      )
    );
    return Promise.all(promises);
  }

  async notifyMention(
    userId: string,
    taskId: string,
    taskTitle: string,
    mentionedBy: string
  ) {
    return this.create(
      userId,
      NotificationType.MENTION,
      "You were mentioned",
      `${mentionedBy} mentioned you in task: ${taskTitle}`,
      taskId
    );
  }
}
