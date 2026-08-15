import {
  Controller, Get, Post, Put, Delete, Patch,
  Body, Param, Query, UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AnnouncementsService, CreateAnnouncementDto } from './announcements.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName } from '../../database/entities/role.entity';
import { User } from '../../database/entities/user.entity';

@ApiTags('Announcements')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly service: AnnouncementsService) {}

  @Post()
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL, RoleName.TEACHER)
  @ApiOperation({ summary: 'Create announcement' })
  create(@CurrentUser() user: User, @Body() dto: CreateAnnouncementDto) {
    return this.service.create(user.schoolId, user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all announcements' })
  findAll(@CurrentUser() user: User, @Query('published') published?: string) {
    return this.service.findAll(user.schoolId, published === 'true');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get announcement by ID' })
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(user.schoolId, id);
  }

  @Put(':id')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL, RoleName.TEACHER)
  @ApiOperation({ summary: 'Update announcement' })
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: Partial<CreateAnnouncementDto>,
  ) {
    return this.service.update(user.schoolId, id, dto);
  }

  @Patch(':id/publish')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL)
  @ApiOperation({ summary: 'Publish announcement' })
  publish(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.publish(user.schoolId, id);
  }

  @Delete(':id')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL)
  @ApiOperation({ summary: 'Delete announcement' })
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(user.schoolId, id);
  }
}
