import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  Request,
  BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname } from "path";
import { randomUUID } from "crypto";
import { AttachmentsService } from "./attachments.service";
import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard";

@Controller("attachments")
@UseGuards(JwtAuthGuard)
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Post("task/:taskId")
  @UseInterceptors(
    FileInterceptor("file", {
      storage: diskStorage({
        destination: "./uploads",
        filename: (req, file, cb) => {
          const uniqueName = `${randomUUID()}${extname(file.originalname)}`;
          cb(null, uniqueName);
        },
      }),
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB
      },
      fileFilter: (req, file, cb) => {
        // Allow images, documents, and common file types
        const allowedMimes = [
          "image/jpeg",
          "image/png",
          "image/gif",
          "image/webp",
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "text/plain",
          "application/zip",
        ];

        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException(
              "Invalid file type. Only images and documents are allowed."
            ),
            false
          );
        }
      },
    })
  )
  async uploadFile(
    @Param("taskId") taskId: string,
    @UploadedFile() file: Express.Multer.File,
    @Request() req
  ) {
    if (!file) {
      throw new BadRequestException("File is required");
    }

    return this.attachmentsService.create(file, taskId, req.user.sub);
  }

  @Get("task/:taskId")
  async getTaskAttachments(@Param("taskId") taskId: string) {
    return this.attachmentsService.findByTask(taskId);
  }

  @Delete(":id")
  async deleteAttachment(@Param("id") id: string, @Request() req) {
    return this.attachmentsService.remove(id, req.user.sub, req.user.role);
  }
}
