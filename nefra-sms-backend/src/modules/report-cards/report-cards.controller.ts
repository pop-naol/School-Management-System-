import {
  Controller, Get, Post, Body, Param, Query,
  UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { IsString, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ReportCardsService } from './report-cards.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName } from '../../database/entities/role.entity';
import { User } from '../../database/entities/user.entity';

class GenerateDto {
  @ApiProperty() classId: string;
  @ApiProperty() semesterId: string;
  @ApiProperty() academicYearId: string;
}

class CommentDto {
  @ApiProperty() @IsString() comment: string;
  @ApiProperty({ enum: ['homeroom','principal'] }) @IsIn(['homeroom','principal']) type: 'homeroom' | 'principal';
}

@ApiTags('Report Cards')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('report-cards')
export class ReportCardsController {
  constructor(private readonly reportCardsService: ReportCardsService) {}

  @Post('generate')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL, RoleName.TEACHER)
  @ApiOperation({ summary: 'Generate report cards for entire class' })
  generate(@CurrentUser() user: User, @Body() dto: GenerateDto) {
    return this.reportCardsService.generateForClass(
      user.schoolId, dto.classId, dto.semesterId, dto.academicYearId,
    );
  }

  @Get('class/:classId')
  @ApiOperation({ summary: 'Get all report cards for a class' })
  @ApiQuery({ name: 'semesterId', required: true })
  getClassCards(
    @CurrentUser() user: User,
    @Param('classId', ParseUUIDPipe) classId: string,
    @Query('semesterId') semesterId: string,
  ) {
    return this.reportCardsService.getClassReportCards(user.schoolId, classId, semesterId);
  }

  @Get('student/:studentId')
  @ApiOperation({ summary: 'Get report card for a student' })
  @ApiQuery({ name: 'semesterId', required: true })
  getStudentCard(
    @CurrentUser() user: User,
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Query('semesterId') semesterId: string,
  ) {
    return this.reportCardsService.getStudentReportCard(user.schoolId, studentId, semesterId);
  }

  @Post('student/:studentId/comment')
  @Roles(RoleName.TEACHER, RoleName.PRINCIPAL, RoleName.SCHOOL_ADMIN)
  @ApiOperation({ summary: 'Add homeroom/principal comment to report card' })
  @ApiQuery({ name: 'semesterId', required: true })
  addComment(
    @CurrentUser() user: User,
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Query('semesterId') semesterId: string,
    @Body() dto: CommentDto,
  ) {
    return this.reportCardsService.addComment(
      user.schoolId, studentId, semesterId, dto.comment, dto.type,
    );
  }

  @Post('class/:classId/publish')
  @Roles(RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL)
  @ApiOperation({ summary: 'Publish all report cards for a class' })
  @ApiQuery({ name: 'semesterId', required: true })
  publish(
    @CurrentUser() user: User,
    @Param('classId', ParseUUIDPipe) classId: string,
    @Query('semesterId') semesterId: string,
  ) {
    return this.reportCardsService.publishClassReportCards(user.schoolId, classId, semesterId);
  }
}
