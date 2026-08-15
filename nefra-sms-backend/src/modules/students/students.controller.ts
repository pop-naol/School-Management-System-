import {
  Controller, Get, Post, Put, Delete, Body,
  Param, Query, UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { StudentsService } from './students.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { RoleName } from '../../database/entities/role.entity';
import { User } from '../../database/entities/user.entity';

@ApiTags('Students')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Post()
  @Roles(RoleName.REGISTRAR, RoleName.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Register a new student' })
  create(@CurrentUser() user: User, @Body() dto: CreateStudentDto) {
    return this.studentsService.create(user.schoolId, dto, user.id);
  }

  @Get()
  @Roles(RoleName.REGISTRAR, RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL, RoleName.TEACHER)
  @ApiOperation({ summary: 'List all students' })
  @ApiQuery({ name: 'search', required: false })
  findAll(
    @CurrentUser() user: User,
    @Query() pagination: PaginationDto,
    @Query('search') search?: string,
  ) {
    return this.studentsService.findAll(user.schoolId, pagination, search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get student by ID' })
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.studentsService.findOne(user.schoolId, id);
  }

  @Put(':id')
  @Roles(RoleName.REGISTRAR, RoleName.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Update student information' })
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: Partial<CreateStudentDto>,
  ) {
    return this.studentsService.update(user.schoolId, id, dto, user.id);
  }

  @Delete(':id')
  @Roles(RoleName.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Delete student (soft delete)' })
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.studentsService.remove(user.schoolId, id, user.id);
  }
}
