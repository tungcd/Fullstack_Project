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
import { CommentsService } from "./comments.service";
import { CreateCommentDto, UpdateCommentDto } from "./dto/comment.dto";
import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard";
import { PaginationDto } from "@/common/dto/pagination.dto";

@Controller("comments")
@UseGuards(JwtAuthGuard)
export class CommentsController {
  constructor(private commentsService: CommentsService) {}

  @Get("task/:taskId")
  findByTask(
    @Param("taskId") taskId: string,
    @Query() pagination: PaginationDto
  ) {
    return this.commentsService.findByTask(taskId, pagination);
  }

  @Post()
  create(@Body() dto: CreateCommentDto, @Req() req) {
    return this.commentsService.create(dto, req.user.sub);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() dto: UpdateCommentDto, @Req() req) {
    return this.commentsService.update(id, dto, req.user.sub);
  }

  @Delete(":id")
  remove(@Param("id") id: string, @Req() req) {
    return this.commentsService.remove(id, req.user.sub, req.user.role);
  }
}
