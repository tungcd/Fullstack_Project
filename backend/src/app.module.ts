import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { TasksModule } from "./tasks/tasks.module";
import { ProjectsModule } from "./projects/projects.module";
import { EventsModule } from "./events/events.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { CommentsModule } from "./comments/comments.module";
import { ActivityLogModule } from "./activity-log/activity-log.module";
import { AttachmentsModule } from "./attachments/attachments.module";
import { AnalyticsModule } from "./analytics/analytics.module";
import { SettingsModule } from "./settings/settings.module";
import { CacheModule } from "./common/cache/cache.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    CacheModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    TasksModule,
    ProjectsModule,
    EventsModule,
    NotificationsModule,
    CommentsModule,
    ActivityLogModule,
    AttachmentsModule,
    AnalyticsModule,
    SettingsModule,
  ],
})
export class AppModule {}
