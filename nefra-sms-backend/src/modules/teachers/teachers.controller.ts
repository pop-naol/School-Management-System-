import {
  Controller, Get, Post, Put, Delete, Body,
  Param, Query, UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TeachersService } from './teachers.service';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { RoleName } from '../../database/entities/role.entity';
import { User } from '../../database/entities/user.entity';

@ApiTags('Teachers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('teachers')
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Post()
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL)
  @ApiOperation({ summary: 'Add a new teacher' })
  create(@CurrentUser() user: User, @Body() dto: CreateTeacherDto) {
    return this.teachersService.create(user.schoolId, dto, user.id);
  }

  @Get()
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL, RoleName.REGISTRAR)
  @ApiOperation({ summary: 'List all teachers' })
  findAll(@CurrentUser() user: User, @Query() pagination: PaginationDto) {
    return this.teachersService.findAll(user.schoolId, pagination);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get teacher by ID' })
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.teachersService.findOne(user.schoolId, id);
  }

  @Put(':id')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL)
  @ApiOperation({ summary: 'Update teacher' })
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: Partial<CreateTeacherDto>,
  ) {
    return this.teachersService.update(user.schoolId, id, dto, user.id);
  }

  @Delete(':id')
  @Roles(RoleName.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Delete teacher (soft delete)' })
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.teachersService.remove(user.schoolId, id, user.id);
  }
}
