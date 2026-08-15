import { IsString, IsUUID, IsOptional, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateClassDto {
  @ApiProperty()
  @IsUUID()
  academicYearId: string;

  @ApiProperty()
  @IsUUID()
  gradeId: string;

  @ApiProperty()
  @IsUUID()
  sectionId: string;

  @ApiProperty({ example: 'Grade 8A' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  homeroomTeacherId?: string;
}

export class AssignStudentDto {
  @ApiProperty()
  @IsUUID()
  studentId: string;
}

export class AssignSubjectDto {
  @ApiProperty()
  @IsUUID()
  subjectId: string;

  @ApiProperty()
  @IsUUID()
  teacherId: string;

  @ApiProperty()
  @IsUUID()
  semesterId: string;
}
