import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExamType } from '../../database/entities/exam-type.entity';
import { Exam } from '../../database/entities/exam.entity';
import { Mark } from '../../database/entities/mark.entity';
import { CreateExamTypeDto, CreateExamDto, BulkMarkEntryDto } from './dto/marks.dto';

// Grading scale helper
function getGradeLetter(percentage: number): string {
  if (percentage >= 90) return 'A+';
  if (percentage >= 85) return 'A';
  if (percentage >= 80) return 'A-';
  if (percentage >= 75) return 'B+';
  if (percentage >= 70) return 'B';
  if (percentage >= 65) return 'B-';
  if (percentage >= 60) return 'C+';
  if (percentage >= 55) return 'C';
  if (percentage >= 50) return 'C-';
  if (percentage >= 45) return 'D';
  return 'F';
}

@Injectable()
export class MarksService {
  constructor(
    @InjectRepository(ExamType) private readonly examTypeRepo: Repository<ExamType>,
    @InjectRepository(Exam)     private readonly examRepo: Repository<Exam>,
    @InjectRepository(Mark)     private readonly markRepo: Repository<Mark>,
  ) {}

  // ─── Exam Types ────────────────────────────────────────────────────────────
  async createExamType(schoolId: string, dto: CreateExamTypeDto) {
    const et = this.examTypeRepo.create({ ...dto, schoolId });
    return this.examTypeRepo.save(et);
  }

  async getExamTypes(schoolId: string) {
    return this.examTypeRepo.find({ where: { schoolId }, order: { weightPercentage: 'ASC' } });
  }

  async deleteExamType(schoolId: string, id: string) {
    const et = await this.examTypeRepo.findOne({ where: { id, schoolId } });
    if (!et) throw new NotFoundException('Exam type not found');
    await this.examTypeRepo.remove(et);
    return { message: 'Exam type deleted' };
  }

  // ─── Exams ─────────────────────────────────────────────────────────────────
  async createExam(schoolId: string, dto: CreateExamDto) {
    const exam = this.examRepo.create({ ...dto, schoolId });
    return this.examRepo.save(exam);
  }

  async getExams(schoolId: string, classId: string, semesterId?: string) {
    const where: any = { schoolId, classId };
    if (semesterId) where.semesterId = semesterId;
    return this.examRepo.find({
      where,
      relations: ['subject', 'examType', 'semester'],
      order: { examDate: 'ASC' },
    });
  }

  async getExam(schoolId: string, id: string) {
    const exam = await this.examRepo.findOne({
      where: { id, schoolId },
      relations: ['subject', 'examType', 'semester', 'class'],
    });
    if (!exam) throw new NotFoundException('Exam not found');
    return exam;
  }

  // ─── Marks Entry ───────────────────────────────────────────────────────────
  async bulkEnterMarks(schoolId: string, examId: string, userId: string, dto: BulkMarkEntryDto) {
    const exam = await this.getExam(schoolId, examId);

    const saved: Mark[] = [];

    for (const entry of dto.marks) {
      const percentage = (entry.marksObtained / Number(exam.totalMarks)) * 100;
      const gradeLetter = getGradeLetter(percentage);

      // Upsert — update if exists, insert if not
      const existing = await this.markRepo.findOne({
        where: { examId, studentId: entry.studentId },
      });

      if (existing) {
        await this.markRepo.update(existing.id, {
          marksObtained: entry.marksObtained,
          gradeLetter,
          remarks: entry.remarks,
          enteredBy: userId,
        });
        saved.push({ ...existing, marksObtained: entry.marksObtained, gradeLetter });
      } else {
        const mark = await this.markRepo.save(
          this.markRepo.create({
            examId,
            studentId: entry.studentId,
            marksObtained: entry.marksObtained,
            gradeLetter,
            remarks: entry.remarks,
            enteredBy: userId,
          }),
        );
        saved.push(mark);
      }
    }

    return { examId, count: saved.length, message: 'Marks saved successfully' };
  }

  async getExamMarks(schoolId: string, examId: string) {
    await this.getExam(schoolId, examId);
    return this.markRepo.find({
      where: { examId },
      relations: ['student'],
      order: { student: { lastName: 'ASC' } },
    });
  }

  // ─── Subject performance report ────────────────────────────────────────────
  async getSubjectReport(schoolId: string, classId: string, subjectId: string, semesterId: string) {
    const exams = await this.examRepo.find({
      where: { schoolId, classId, subjectId, semesterId },
      relations: ['examType'],
    });

    if (exams.length === 0) return { exams: [], studentReports: [] };

    // Get all marks for all exams
    const allMarks = await this.markRepo
      .createQueryBuilder('m')
      .innerJoinAndSelect('m.student', 'student')
      .innerJoin('m.exam', 'exam')
      .where('exam.class_id = :classId', { classId })
      .andWhere('exam.subject_id = :subjectId', { subjectId })
      .andWhere('exam.semester_id = :semesterId', { semesterId })
      .getMany();

    // Group marks by student
    const studentMap = new Map<string, any>();
    for (const mark of allMarks) {
      if (!studentMap.has(mark.studentId)) {
        studentMap.set(mark.studentId, {
          student: mark.student,
          marks: [],
          weightedTotal: 0,
          totalWeight: 0,
        });
      }
      const exam = exams.find((e) => e.id === mark.examId);
      if (exam) {
        const pct = (Number(mark.marksObtained) / Number(exam.totalMarks)) * 100;
        const weighted = pct * (Number(exam.examType.weightPercentage) / 100);
        studentMap.get(mark.studentId).marks.push({
          examId: exam.id, examName: exam.name,
          examType: exam.examType.name,
          marksObtained: mark.marksObtained,
          totalMarks: exam.totalMarks,
          percentage: Math.round(pct * 100) / 100,
          gradeLetter: mark.gradeLetter,
          weight: exam.examType.weightPercentage,
        });
        studentMap.get(mark.studentId).weightedTotal += weighted;
        studentMap.get(mark.studentId).totalWeight += Number(exam.examType.weightPercentage);
      }
    }

    const studentReports = Array.from(studentMap.values()).map((s) => ({
      student: s.student,
      marks: s.marks,
      finalPercentage: s.totalWeight > 0
        ? Math.round((s.weightedTotal / s.totalWeight) * 100 * 100) / 100
        : 0,
      finalGrade: getGradeLetter(
        s.totalWeight > 0 ? (s.weightedTotal / s.totalWeight) * 100 : 0
      ),
    }));

    return { exams, studentReports };
  }
}
