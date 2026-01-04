import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from "@nestjs/common";
import { TasksService } from "./tasks.service";
import { CreateTaskDto, UpdateTaskDto, FilterTaskDto } from "./dto/task.dto";
import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard";
import { PaginationDto } from "@/common/dto/pagination.dto";

@Controller("tasks")
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private tasksService: TasksService) {}

  @Get()
  findAll(@Query() filters: FilterTaskDto, @Query() pagination: PaginationDto) {
    return this.tasksService.findAll(filters, pagination);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.tasksService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateTaskDto, @Req() req) {
    return this.tasksService.create(dto, req.user.sub);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() dto: UpdateTaskDto, @Req() req) {
    return this.tasksService.update(id, dto, req.user.sub, req.user.role);
  }

  @Delete(":id")
  remove(@Param("id") id: string, @Req() req) {
    return this.tasksService.remove(id, req.user.sub, req.user.role);
  }
}
