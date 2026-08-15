import {
  IsString, IsEnum, IsOptional,
  IsNotEmpty, IsDateString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Gender } from '../../../database/entities/user.entity';

export class CreateStudentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ enum: Gender })
  @IsEnum(Gender)
  gender: Gender;

  @ApiProperty({ example: '2010-05-15' })
  @IsDateString()
  dateOfBirth: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  studentIdNumber?: string; // auto-generated if not provided

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  enrollmentDate?: string;

  // Parent info
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentFirstName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentLastName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentEmail?: string;

  @ApiPropertyOptional({ enum: ['father', 'mother', 'guardian'] })
  @IsOptional()
  @IsEnum(['father', 'mother', 'guardian'])
  parentRelationship?: 'father' | 'mother' | 'guardian';
}
