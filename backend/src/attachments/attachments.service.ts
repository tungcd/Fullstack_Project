import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import * as fs from "fs";
import * as path from "path";

@Injectable()
export class AttachmentsService {
  constructor(private prisma: PrismaService) {}

  async create(file: Express.Multer.File, taskId: string, userId: string) {
    // Check if task exists
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException("Task not found");
    }

    // Save attachment metadata to database
    const attachment = await this.prisma.attachment.create({
      data: {
        fileName: file.originalname,
        fileUrl: `/uploads/${file.filename}`,
        fileSize: file.size,
        mimeType: file.mimetype,
        taskId,
        uploadedById: userId,
      },
      include: {
        uploadedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return attachment;
  }

  async findByTask(taskId: string) {
    return this.prisma.attachment.findMany({
      where: { taskId },
      include: {
        uploadedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async remove(id: string, userId: string, userRole: string) {
    const attachment = await this.prisma.attachment.findUnique({
      where: { id },
    });

    if (!attachment) {
      throw new NotFoundException("Attachment not found");
    }

    // Only owner or admin can delete
    if (attachment.uploadedById !== userId && userRole !== "ADMIN") {
      throw new NotFoundException("Not authorized to delete this attachment");
    }

    // Delete file from filesystem
    const filePath = path.join(
      process.cwd(),
      "uploads",
      path.basename(attachment.fileUrl)
    );
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete from database
    await this.prisma.attachment.delete({
      where: { id },
    });

    return { message: "Attachment deleted successfully" };
  }
}
