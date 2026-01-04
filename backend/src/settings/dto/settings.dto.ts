import {
  IsString,
  IsOptional,
  IsEmail,
  MinLength,
  IsEnum,
} from "class-validator";

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsOptional()
  @IsString()
  bio?: string;
}

export class ChangePasswordDto {
  @IsString()
  currentPassword: string;

  @IsString()
  @MinLength(6)
  newPassword: string;
}

export enum NotificationPreference {
  ALL = "ALL",
  MENTIONS_ONLY = "MENTIONS_ONLY",
  NONE = "NONE",
}

export class UpdatePreferencesDto {
  @IsOptional()
  @IsEnum(NotificationPreference)
  emailNotifications?: NotificationPreference;

  @IsOptional()
  @IsString()
  theme?: string;

  @IsOptional()
  @IsString()
  language?: string;
}
