import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { AnalyticsService } from "./analytics.service";
import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard";

@Controller("analytics")
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get("tasks/statistics")
  getTaskStatistics() {
    return this.analyticsService.getTaskStatistics();
  }

  @Get("projects/statistics")
  getProjectStatistics() {
    return this.analyticsService.getProjectStatistics();
  }

  @Get("users/workload")
  getUserWorkload() {
    return this.analyticsService.getUserWorkload();
  }

  @Get("completion-trend")
  getCompletionTrend(@Query("days") days?: string) {
    const daysNumber = days ? parseInt(days, 10) : 30;
    return this.analyticsService.getCompletionTrend(daysNumber);
  }

  @Get("recent-activities")
  getRecentActivities(@Query("limit") limit?: string) {
    const limitNumber = limit ? parseInt(limit, 10) : 10;
    return this.analyticsService.getRecentActivities(limitNumber);
  }
}
