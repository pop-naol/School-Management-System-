import {
  Controller, Get, Post, Body, Param, Query,
  UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { TakeAttendanceDto } from './dto/attendance.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName } from '../../database/entities/role.entity';
import { User } from '../../database/entities/user.entity';

@ApiTags('Attendance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post()
  @Roles(RoleName.TEACHER, RoleName.SCHOOL_ADMIN, RoleName.PRINCIPAL)
  @ApiOperation({ summary: 'Take attendance for a class' })
  takeAttendance(@CurrentUser() user: User, @Body() dto: TakeAttendanceDto) {
    return this.attendanceService.takeAttendance(user.schoolId, user.id, dto);
  }

  @Get('sessions/:id')
  @ApiOperation({ summary: 'Get attendance session with records' })
  getSession(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.attendanceService.getSession(user.schoolId, id);
  }

  @Get('classes/:classId/sessions')
  @ApiOperation({ summary: 'Get all attendance sessions for a class' })
  @ApiQuery({ name: 'semesterId', required: false })
  getClassSessions(
    @CurrentUser() user: User,
    @Param('classId', ParseUUIDPipe) classId: string,
    @Query('semesterId') semesterId?: string,
  ) {
    return this.attendanceService.getClassSessions(user.schoolId, classId, semesterId);
  }

  @Get('classes/:classId/daily')
  @ApiOperation({ summary: 'Get daily attendance report for a class' })
  @ApiQuery({ name: 'date', required: true, example: '2026-09-01' })
  getDailyReport(
    @CurrentUser() user: User,
    @Param('classId', ParseUUIDPipe) classId: string,
    @Query('date') date: string,
  ) {
    return this.attendanceService.getDailyReport(user.schoolId, classId, date);
  }

  @Get('students/:studentId/summary')
  @ApiOperation({ summary: 'Get attendance summary for a student' })
  @ApiQuery({ name: 'semesterId', required: true })
  getStudentSummary(
    @CurrentUser() user: User,
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Query('semesterId') semesterId: string,
  ) {
    return this.attendanceService.getStudentSummary(user.schoolId, studentId, semesterId);
  }
}
