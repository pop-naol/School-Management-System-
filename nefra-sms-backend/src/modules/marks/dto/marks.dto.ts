import {
  IsString, IsUUID, IsNumber, IsOptional,
  IsDateString, IsArray, ValidateNested, Min, Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateExamTypeDto {
  @ApiProperty({ example: 'Final Exam' })
  @IsString()
  name: string;

  @ApiProperty({ example: 50 })
  @IsNumber()
  @Min(1)
  @Max(100)
  weightPercentage: number;
}

export class CreateExamDto {
  @ApiProperty()
  @IsUUID()
  classId: string;

  @ApiProperty()
  @IsUUID()
  subjectId: string;

  @ApiProperty()
  @IsUUID()
  examTypeId: string;

  @ApiProperty()
  @IsUUID()
  semesterId: string;

  @ApiProperty({ example: 'Mid Exam — Semester 1' })
  @IsString()
  name: string;

  @ApiProperty({ example: 100 })
  @IsNumber()
  totalMarks: number;

  @ApiPropertyOptional({ example: '2026-11-15' })
  @IsOptional()
  @IsDateString()
  examDate?: string;
}

export class MarkEntryDto {
  @ApiProperty()
  @IsUUID()
  studentId: string;

  @ApiProperty({ example: 85.5 })
  @IsNumber()
  @Min(0)
  marksObtained: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

export class BulkMarkEntryDto {
  @ApiProperty({ type: [MarkEntryDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MarkEntryDto)
  marks: MarkEntryDto[];
}
