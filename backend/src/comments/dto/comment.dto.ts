import { IsString, IsOptional, IsUUID } from "class-validator";

export class CreateCommentDto {
  @IsString()
  content: string;

  @IsUUID()
  taskId: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;
}

export class UpdateCommentDto {
  @IsOptional()
  @IsString()
  content?: string;
}
