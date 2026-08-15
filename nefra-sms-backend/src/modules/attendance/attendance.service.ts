import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { AttendanceSession } from '../../database/entities/attendance-session.entity';
import { AttendanceRecord, AttendanceStatus } from '../../database/entities/attendance-record.entity';
import { Teacher } from '../../database/entities/teacher.entity';
import { TakeAttendanceDto } from './dto/attendance.dto';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectRepository(AttendanceSession) private readonly sessionRepo: Repository<AttendanceSession>,
    @InjectRepository(AttendanceRecord)  private readonly recordRepo: Repository<AttendanceRecord>,
    @InjectRepository(Teacher)           private readonly teacherRepo: Repository<Teacher>,
  ) {}

  // ─── Take attendance (create session + records) ───────────────────────────
  async takeAttendance(schoolId: string, userId: string, dto: TakeAttendanceDto) {
    // Find teacher profile for this user
    const teacher = await this.teacherRepo.findOne({ where: { userId, schoolId } });
    if (!teacher) throw new NotFoundException('Teacher profile not found');

    // Check if session already exists for this class/subject/date
    const existing = await this.sessionRepo.findOne({
      where: { classId: dto.classId, subjectId: dto.subjectId ?? null, date: dto.date },
    });

    let session: AttendanceSession;

    if (existing) {
      // Update existing session records
      session = existing;
      // Delete old records and re-save
      await this.recordRepo.delete({ attendanceSessionId: session.id });
    } else {
      session = await this.sessionRepo.save(
        this.sessionRepo.create({
          schoolId,
          classId: dto.classId,
          subjectId: dto.subjectId ?? null,
          teacherId: teacher.id,
          semesterId: dto.semesterId,
          date: dto.date,
        }),
      );
    }

    // Save all records
    const records = dto.records.map((r) =>
      this.recordRepo.create({
        attendanceSessionId: session.id,
        studentId: r.studentId,
        status: r.status,
        note: r.note,
      }),
    );

    await this.recordRepo.save(records);

    return this.getSession(schoolId, session.id);
  }

  // ─── Get single session with records ─────────────────────────────────────
  async getSession(schoolId: string, sessionId: string) {
    const session = await this.sessionRepo.findOne({
      where: { id: sessionId, schoolId },
      relations: ['class', 'subject', 'teacher', 'teacher.user', 'semester'],
    });
    if (!session) throw new NotFoundException('Attendance session not found');

    const records = await this.recordRepo.find({
      where: { attendanceSessionId: sessionId },
      relations: ['student'],
      order: { student: { lastName: 'ASC' } },
    });

    return { ...session, records };
  }

  // ─── Get sessions for a class ─────────────────────────────────────────────
  async getClassSessions(schoolId: string, classId: string, semesterId?: string) {
    const where: any = { schoolId, classId };
    if (semesterId) where.semesterId = semesterId;

    return this.sessionRepo.find({
      where,
      relations: ['subject', 'teacher', 'teacher.user'],
      order: { date: 'DESC' },
    });
  }

  // ─── Daily attendance report for a class ─────────────────────────────────
  async getDailyReport(schoolId: string, classId: string, date: string) {
    const sessions = await this.sessionRepo.find({
      where: { schoolId, classId, date },
      relations: ['subject'],
    });

    if (sessions.length === 0) return { date, classId, sessions: [] };

    const result = await Promise.all(
      sessions.map(async (s) => {
        const records = await this.recordRepo.find({
          where: { attendanceSessionId: s.id },
          relations: ['student'],
        });
        const summary = {
          present: records.filter((r) => r.status === AttendanceStatus.PRESENT).length,
          absent:  records.filter((r) => r.status === AttendanceStatus.ABSENT).length,
          late:    records.filter((r) => r.status === AttendanceStatus.LATE).length,
          excused: records.filter((r) => r.status === AttendanceStatus.EXCUSED).length,
          total:   records.length,
        };
        return { session: s, records, summary };
      }),
    );

    return { date, classId, sessions: result };
  }

  // ─── Student attendance summary ────────────────────────────────────────────
  async getStudentSummary(schoolId: string, studentId: string, semesterId: string) {
    const records = await this.recordRepo
      .createQueryBuilder('r')
      .innerJoin('r.attendanceSession', 's')
      .where('s.school_id = :schoolId', { schoolId })
      .andWhere('r.student_id = :studentId', { studentId })
      .andWhere('s.semester_id = :semesterId', { semesterId })
      .select('r.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('r.status')
      .getRawMany();

    const summary: Record<string, number> = {
      present: 0, absent: 0, late: 0, excused: 0, total: 0,
    };

    records.forEach((r) => {
      summary[r.status] = parseInt(r.count);
      summary.total += parseInt(r.count);
    });

    const attendanceRate = summary.total > 0
      ? Math.round(((summary.present + summary.late) / summary.total) * 100)
      : 0;

    return { studentId, semesterId, ...summary, attendanceRate };
  }
}
