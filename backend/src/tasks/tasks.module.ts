import { Module } from "@nestjs/common";
import { TasksController } from "./tasks.controller";
import { TasksService } from "./tasks.service";
import { PrismaModule } from "@/prisma/prisma.module";
import { ActivityLogModule } from "@/activity-log/activity-log.module";

@Module({
  imports: [PrismaModule, ActivityLogModule],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TasksService],
})
export class TasksModule {}
