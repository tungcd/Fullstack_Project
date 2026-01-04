import {
  Controller,
  Get,
  Put,
  Delete,
  Param,
  UseGuards,
  Req,
} from "@nestjs/common";
import { NotificationsService } from "./notifications.service";
import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard";

@Controller("notifications")
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  findAll(@Req() req) {
    return this.notificationsService.findAll(req.user.sub);
  }

  @Get("unread-count")
  getUnreadCount(@Req() req) {
    return this.notificationsService.getUnreadCount(req.user.sub);
  }

  @Put(":id/read")
  markAsRead(@Param("id") id: string, @Req() req) {
    return this.notificationsService.markAsRead(id, req.user.sub);
  }

  @Put("read-all")
  markAllAsRead(@Req() req) {
    return this.notificationsService.markAllAsRead(req.user.sub);
  }

  @Delete(":id")
  delete(@Param("id") id: string, @Req() req) {
    return this.notificationsService.deleteNotification(id, req.user.sub);
  }
}
