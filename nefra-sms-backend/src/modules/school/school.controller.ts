import {
  Controller, Get, Post, Put, Body, Param,
  UseGuards, ParseUUIDPipe, Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SchoolService } from './school.service';
import { CreateSchoolDto } from './dto/create-school.dto';
import {
  CreateAcademicYearDto, CreateSemesterDto,
  CreateGradeDto, CreateSectionDto, CreateSubjectDto,
} from './dto/create-academic-year.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName } from '../../database/entities/role.entity';
import { User } from '../../database/entities/user.entity';

@ApiTags('School Setup')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('school')
export class SchoolController {
  constructor(private readonly schoolService: SchoolService) {}

  @Get()
  @ApiOperation({ summary: 'Get school information' })
  getSchool(@CurrentUser() user: User) {
    return this.schoolService.getSchool(user.schoolId);
  }

  @Put()
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update school information' })
  updateSchool(@CurrentUser() user: User, @Body() dto: CreateSchoolDto) {
    return this.schoolService.updateSchool(user.schoolId, dto);
  }

  // ─── Academic Years ─────────────────────────────────────────────────────────

  @Post('academic-years')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create academic year' })
  createYear(@CurrentUser() user: User, @Body() dto: CreateAcademicYearDto) {
    return this.schoolService.createAcademicYear(user.schoolId, dto);
  }

  @Get('academic-years')
  @ApiOperation({ summary: 'List academic years' })
  getYears(@CurrentUser() user: User) {
    return this.schoolService.getAcademicYears(user.schoolId);
  }

  @Put('academic-years/:id/activate')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.SUPER_ADMIN)
  @ApiOperation({ summary: 'Activate an academic year' })
  activateYear(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.schoolService.activateAcademicYear(user.schoolId, id);
  }

  // ─── Semesters ──────────────────────────────────────────────────────────────

  @Post('semesters')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create semester' })
  createSemester(@CurrentUser() user: User, @Body() dto: CreateSemesterDto) {
    return this.schoolService.createSemester(user.schoolId, dto);
  }

  @Get('semesters')
  @ApiOperation({ summary: 'List semesters' })
  getSemesters(@CurrentUser() user: User, @Query('academicYearId') yearId?: string) {
    return this.schoolService.getSemesters(user.schoolId, yearId);
  }

  // ─── Grades ─────────────────────────────────────────────────────────────────

  @Post('grades')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create grade' })
  createGrade(@CurrentUser() user: User, @Body() dto: CreateGradeDto) {
    return this.schoolService.createGrade(user.schoolId, dto);
  }

  @Get('grades')
  @ApiOperation({ summary: 'List grades' })
  getGrades(@CurrentUser() user: User) {
    return this.schoolService.getGrades(user.schoolId);
  }

  // ─── Sections ───────────────────────────────────────────────────────────────

  @Post('sections')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create section' })
  createSection(@CurrentUser() user: User, @Body() dto: CreateSectionDto) {
    return this.schoolService.createSection(user.schoolId, dto);
  }

  @Get('sections')
  @ApiOperation({ summary: 'List sections' })
  getSections(@CurrentUser() user: User, @Query('gradeId') gradeId?: string) {
    return this.schoolService.getSections(user.schoolId, gradeId);
  }

  // ─── Subjects ───────────────────────────────────────────────────────────────

  @Post('subjects')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create subject' })
  createSubject(@CurrentUser() user: User, @Body() dto: CreateSubjectDto) {
    return this.schoolService.createSubject(user.schoolId, dto);
  }

  @Get('subjects')
  @ApiOperation({ summary: 'List subjects' })
  getSubjects(@CurrentUser() user: User) {
    return this.schoolService.getSubjects(user.schoolId);
  }
}
