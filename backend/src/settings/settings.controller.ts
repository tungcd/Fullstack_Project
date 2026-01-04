import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname } from "path";
import { randomUUID } from "crypto";
import { SettingsService } from "./settings.service";
import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard";
import {
  UpdateProfileDto,
  ChangePasswordDto,
  UpdatePreferencesDto,
} from "./dto/settings.dto";

@Controller("settings")
@UseGuards(JwtAuthGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get("profile")
  getProfile(@Request() req) {
    return this.settingsService.getProfile(req.user.sub);
  }

  @Put("profile")
  updateProfile(@Request() req, @Body() dto: UpdateProfileDto) {
    return this.settingsService.updateProfile(req.user.sub, dto);
  }

  @Post("change-password")
  changePassword(@Request() req, @Body() dto: ChangePasswordDto) {
    return this.settingsService.changePassword(req.user.sub, dto);
  }

  @Get("preferences")
  getPreferences(@Request() req) {
    return this.settingsService.getPreferences(req.user.sub);
  }

  @Put("preferences")
  updatePreferences(@Request() req, @Body() dto: UpdatePreferencesDto) {
    return this.settingsService.updatePreferences(req.user.sub, dto);
  }

  @Post("avatar")
  @UseInterceptors(
    FileInterceptor("avatar", {
      storage: diskStorage({
        destination: "./uploads",
        filename: (req, file, cb) => {
          const uniqueName = `avatar-${randomUUID()}${extname(
            file.originalname
          )}`;
          cb(null, uniqueName);
        },
      }),
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
      },
      fileFilter: (req, file, cb) => {
        const allowedMimes = [
          "image/jpeg",
          "image/png",
          "image/gif",
          "image/webp",
        ];
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error("Only image files are allowed"), false);
        }
      },
    })
  )
  uploadAvatar(@Request() req, @UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new Error("No file uploaded");
    }
    console.log("Uploaded file:", file);
    return this.settingsService.uploadAvatar(req.user.sub, file);
  }
}
