import {
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  currentPassword?: string;

  @ValidateIf(
    (o: UpdateProfileDto) =>
      o.newPassword !== undefined || o.currentPassword !== undefined,
  )
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  newPassword?: string;
}
