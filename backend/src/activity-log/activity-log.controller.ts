import { Controller, Get, Query, Param, UseGuards, Req } from "@nestjs/common";
import { ActivityLogService } from "./activity-log.service";
import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard";

@Controller("activity-log")
@UseGuards(JwtAuthGuard)
export class ActivityLogController {
  constructor(private activityLogService: ActivityLogService) {}

  @Get("task/:taskId")
  findByTask(@Param("taskId") taskId: string) {
    return this.activityLogService.findByTask(taskId);
  }

  @Get("user")
  findByUser(@Req() req, @Query("limit") limit?: string) {
    return this.activityLogService.findByUser(
      req.user.sub,
      limit ? parseInt(limit) : 50
    );
  }

  @Get("recent")
  findRecent(@Query("limit") limit?: string) {
    return this.activityLogService.findRecent(limit ? parseInt(limit) : 100);
  }
}
