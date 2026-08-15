import {
  Controller, Get, Post, Body,
  Param, Query, UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ClassesService } from './classes.service';
import { CreateClassDto, AssignStudentDto, AssignSubjectDto } from './dto/create-class.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName } from '../../database/entities/role.entity';
import { User } from '../../database/entities/user.entity';

@ApiTags('Classes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL)
  @ApiOperation({ summary: 'Create a class' })
  create(@CurrentUser() user: User, @Body() dto: CreateClassDto) {
    return this.classesService.create(user.schoolId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all classes' })
  @ApiQuery({ name: 'academicYearId', required: false })
  findAll(@CurrentUser() user: User, @Query('academicYearId') yearId?: string) {
    return this.classesService.findAll(user.schoolId, yearId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get class by ID' })
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.classesService.findOne(user.schoolId, id);
  }

  // ─── Students ───────────────────────────────────────────────────────────────

  @Post(':id/students')
  @Roles(RoleName.REGISTRAR, RoleName.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Assign student to class' })
  assignStudent(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) classId: string,
    @Body() dto: AssignStudentDto,
  ) {
    return this.classesService.assignStudent(user.schoolId, classId, dto);
  }

  @Get(':id/students')
  @ApiOperation({ summary: 'Get students in class' })
  getStudents(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) classId: string) {
    return this.classesService.getClassStudents(user.schoolId, classId);
  }

  // ─── Subjects ───────────────────────────────────────────────────────────────

  @Post(':id/subjects')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL)
  @ApiOperation({ summary: 'Assign subject and teacher to class' })
  assignSubject(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) classId: string,
    @Body() dto: AssignSubjectDto,
  ) {
    return this.classesService.assignSubject(user.schoolId, classId, dto);
  }

  @Get(':id/subjects')
  @ApiOperation({ summary: 'Get subjects in class' })
  getSubjects(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) classId: string) {
    return this.classesService.getClassSubjects(user.schoolId, classId);
  }

  @Get('teacher/:teacherId/subjects')
  @ApiOperation({ summary: "Get all class-subject assignments for a teacher" })
  getTeacherClasses(
    @Param('teacherId', ParseUUIDPipe) teacherId: string,
  ) {
    return this.classesService.getTeacherClasses(teacherId);
  }
}
