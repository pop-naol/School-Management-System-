import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { AttendanceSession } from '../../database/entities/attendance-session.entity';
import { AttendanceRecord } from '../../database/entities/attendance-record.entity';
import { Teacher } from '../../database/entities/teacher.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AttendanceSession, AttendanceRecord, Teacher])],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
