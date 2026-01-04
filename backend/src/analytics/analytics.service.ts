import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { CacheService } from "@/common/cache/cache.service";

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService, private cache: CacheService) {}

  async getTaskStatistics() {
    const cacheKey = "analytics:task-stats";
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const [
      totalTasks,
      tasksByStatus,
      tasksByPriority,
      overdueTasks,
      completedThisWeek,
      completedThisMonth,
    ] = await Promise.all([
      // Total tasks
      this.prisma.task.count(),

      // Tasks by status
      this.prisma.task.groupBy({
        by: ["status"],
        _count: true,
      }),

      // Tasks by priority
      this.prisma.task.groupBy({
        by: ["priority"],
        _count: true,
      }),

      // Overdue tasks
      this.prisma.task.count({
        where: {
          dueDate: {
            lt: new Date(),
          },
          status: {
            notIn: ["DONE"],
          },
        },
      }),

      // Completed this week
      this.prisma.task.count({
        where: {
          status: "DONE",
          updatedAt: {
            gte: this.getStartOfWeek(),
          },
        },
      }),

      // Completed this month
      this.prisma.task.count({
        where: {
          status: "DONE",
          updatedAt: {
            gte: this.getStartOfMonth(),
          },
        },
      }),
    ]);

    const result = {
      totalTasks,
      byStatus: tasksByStatus.reduce((acc, item) => {
        acc[item.status] = item._count;
        return acc;
      }, {}),
      byPriority: tasksByPriority.reduce((acc, item) => {
        acc[item.priority] = item._count;
        return acc;
      }, {}),
      overdueTasks,
      completedThisWeek,
      completedThisMonth,
    };

    // Cache for 2 minutes
    this.cache.set(cacheKey, result, 2 * 60 * 1000);
    return result;
  }

  async getProjectStatistics() {
    const projects = await this.prisma.project.findMany({
      include: {
        tasks: {
          select: {
            status: true,
          },
        },
        _count: {
          select: {
            tasks: true,
            members: true,
          },
        },
      },
    });

    return projects.map((project) => {
      const tasksByStatus = project.tasks.reduce((acc, task) => {
        acc[task.status] = (acc[task.status] || 0) + 1;
        return acc;
      }, {});

      const completedTasks = tasksByStatus["DONE"] || 0;
      const totalTasks = project._count.tasks;
      const completionRate =
        totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

      return {
        id: project.id,
        name: project.name,
        totalTasks,
        completedTasks,
        completionRate: Math.round(completionRate),
        memberCount: project._count.members,
        tasksByStatus,
      };
    });
  }

  async getUserWorkload() {
    const users = await this.prisma.user.findMany({
      include: {
        assignedTasks: {
          select: {
            status: true,
            priority: true,
          },
        },
        _count: {
          select: {
            assignedTasks: true,
          },
        },
      },
    });

    return users.map((user) => {
      const tasksByStatus = user.assignedTasks.reduce((acc, task) => {
        acc[task.status] = (acc[task.status] || 0) + 1;
        return acc;
      }, {});

      const activeTasks =
        (tasksByStatus["TODO"] || 0) +
        (tasksByStatus["IN_PROGRESS"] || 0) +
        (tasksByStatus["REVIEW"] || 0);

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        totalTasks: user._count.assignedTasks,
        activeTasks,
        completedTasks: tasksByStatus["DONE"] || 0,
        tasksByStatus,
      };
    });
  }

  async getCompletionTrend(days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const completedTasks = await this.prisma.task.findMany({
      where: {
        status: "DONE",
        updatedAt: {
          gte: startDate,
        },
      },
      select: {
        updatedAt: true,
      },
    });

    // Group by date
    const trendData = {};
    completedTasks.forEach((task) => {
      const date = task.updatedAt.toISOString().split("T")[0];
      trendData[date] = (trendData[date] || 0) + 1;
    });

    return Object.entries(trendData)
      .map(([date, count]) => ({
        date,
        count,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async getRecentActivities(limit: number = 10) {
    const activities = await this.prisma.activityLog.findMany({
      take: limit,
      orderBy: {
        createdAt: "desc",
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
        task: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    return activities;
  }

  private getStartOfWeek(): Date {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    return new Date(now.setDate(diff));
  }

  private getStartOfMonth(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
}
