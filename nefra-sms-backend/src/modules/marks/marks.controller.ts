import {
  Controller, Get, Post, Delete, Body, Param, Query,
  UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { MarksService } from './marks.service';
import { CreateExamTypeDto, CreateExamDto, BulkMarkEntryDto } from './dto/marks.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName } from '../../database/entities/role.entity';
import { User } from '../../database/entities/user.entity';

@ApiTags('Marks & Exams')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('marks')
export class MarksController {
  constructor(private readonly marksService: MarksService) {}

  // ─── Exam Types ─────────────────────────────────────────────────────────────
  @Post('exam-types')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL)
  @ApiOperation({ summary: 'Create exam type (e.g. Final Exam, 50%)' })
  createExamType(@CurrentUser() user: User, @Body() dto: CreateExamTypeDto) {
    return this.marksService.createExamType(user.schoolId, dto);
  }

  @Get('exam-types')
  @ApiOperation({ summary: 'List exam types' })
  getExamTypes(@CurrentUser() user: User) {
    return this.marksService.getExamTypes(user.schoolId);
  }

  @Delete('exam-types/:id')
  @Roles(RoleName.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Delete exam type' })
  deleteExamType(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.marksService.deleteExamType(user.schoolId, id);
  }

  // ─── Exams ──────────────────────────────────────────────────────────────────
  @Post('exams')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL, RoleName.TEACHER)
  @ApiOperation({ summary: 'Create an exam' })
  createExam(@CurrentUser() user: User, @Body() dto: CreateExamDto) {
    return this.marksService.createExam(user.schoolId, dto);
  }

  @Get('exams')
  @ApiOperation({ summary: 'List exams for a class' })
  @ApiQuery({ name: 'classId', required: true })
  @ApiQuery({ name: 'semesterId', required: false })
  getExams(
    @CurrentUser() user: User,
    @Query('classId') classId: string,
    @Query('semesterId') semesterId?: string,
  ) {
    return this.marksService.getExams(user.schoolId, classId, semesterId);
  }

  @Get('exams/:id')
  @ApiOperation({ summary: 'Get exam details' })
  getExam(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.marksService.getExam(user.schoolId, id);
  }

  // ─── Marks Entry ────────────────────────────────────────────────────────────
  @Post('exams/:id/marks')
  @Roles(RoleName.TEACHER, RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL)
  @ApiOperation({ summary: 'Bulk enter marks for an exam' })
  bulkEnterMarks(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) examId: string,
    @Body() dto: BulkMarkEntryDto,
  ) {
    return this.marksService.bulkEnterMarks(user.schoolId, examId, user.id, dto);
  }

  @Get('exams/:id/marks')
  @ApiOperation({ summary: 'Get all marks for an exam' })
  getExamMarks(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) examId: string) {
    return this.marksService.getExamMarks(user.schoolId, examId);
  }

  // ─── Reports ────────────────────────────────────────────────────────────────
  @Get('report/subject')
  @ApiOperation({ summary: 'Get subject performance report for a class' })
  @ApiQuery({ name: 'classId', required: true })
  @ApiQuery({ name: 'subjectId', required: true })
  @ApiQuery({ name: 'semesterId', required: true })
  getSubjectReport(
    @CurrentUser() user: User,
    @Query('classId') classId: string,
    @Query('subjectId') subjectId: string,
    @Query('semesterId') semesterId: string,
  ) {
    return this.marksService.getSubjectReport(user.schoolId, classId, subjectId, semesterId);
  }
}
