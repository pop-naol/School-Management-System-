import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReportCard } from '../../database/entities/report-card.entity';
import { Exam } from '../../database/entities/exam.entity';
import { Mark } from '../../database/entities/mark.entity';
import { ClassStudent } from '../../database/entities/class-student.entity';

@Injectable()
export class ReportCardsService {
  constructor(
    @InjectRepository(ReportCard)   private readonly reportCardRepo: Repository<ReportCard>,
    @InjectRepository(Exam)         private readonly examRepo: Repository<Exam>,
    @InjectRepository(Mark)         private readonly markRepo: Repository<Mark>,
    @InjectRepository(ClassStudent) private readonly classStudentRepo: Repository<ClassStudent>,
  ) {}

  // ─── Generate report cards for entire class ────────────────────────────────
  async generateForClass(schoolId: string, classId: string, semesterId: string, academicYearId: string) {
    // Get all active students in class
    const enrollments = await this.classStudentRepo.find({
      where: { classId, status: 'active' as any },
      relations: ['student'],
    });

    if (enrollments.length === 0) {
      return { message: 'No active students in class', count: 0 };
    }

    // Get all exams for this class + semester
    const exams = await this.examRepo.find({
      where: { schoolId, classId, semesterId },
      relations: ['examType', 'subject'],
    });

    const generated: ReportCard[] = [];

    for (const enrollment of enrollments) {
      const studentId = enrollment.studentId;

      // Get all marks for this student
      const marks = await this.markRepo.find({
        where: { studentId },
        relations: ['exam', 'exam.examType', 'exam.subject'],
      });

      // Filter marks to only this class/semester exams
      const relevantMarks = marks.filter((m) =>
        exams.some((e) => e.id === m.examId),
      );

      // Calculate weighted average per subject
      const subjectMap = new Map<string, { subject: any; weightedSum: number; totalWeight: number }>();

      for (const mark of relevantMarks) {
        const exam = exams.find((e) => e.id === mark.examId);
        if (!exam) continue;

        const subjectId = exam.subjectId;
        if (!subjectMap.has(subjectId)) {
          subjectMap.set(subjectId, {
            subject: exam.subject,
            weightedSum: 0,
            totalWeight: 0,
          });
        }

        const pct = (Number(mark.marksObtained) / Number(exam.totalMarks)) * 100;
        const weight = Number(exam.examType.weightPercentage);
        subjectMap.get(subjectId).weightedSum  += pct * (weight / 100);
        subjectMap.get(subjectId).totalWeight  += weight;
      }

      // Calculate overall average
      const subjectAverages: number[] = [];
      for (const [, val] of subjectMap) {
        if (val.totalWeight > 0) {
          subjectAverages.push((val.weightedSum / val.totalWeight) * 100);
        }
      }

      const totalAverage = subjectAverages.length > 0
        ? Math.round((subjectAverages.reduce((a, b) => a + b, 0) / subjectAverages.length) * 100) / 100
        : null;

      // Upsert report card
      const existing = await this.reportCardRepo.findOne({
        where: { studentId, semesterId },
      });

      const reportData = {
        schoolId, studentId, classId, semesterId, academicYearId,
        totalAverage,
        generatedAt: new Date(),
      };

      let card: ReportCard;
      if (existing) {
        await this.reportCardRepo.update(existing.id, reportData);
        card = { ...existing, ...reportData } as ReportCard;
      } else {
        card = await this.reportCardRepo.save(this.reportCardRepo.create(reportData));
      }

      generated.push(card);
    }

    // Calculate ranks
    const sorted = [...generated]
      .filter((c) => c.totalAverage !== null)
      .sort((a, b) => Number(b.totalAverage) - Number(a.totalAverage));

    for (let i = 0; i < sorted.length; i++) {
      await this.reportCardRepo.update(sorted[i].id, { rankInClass: i + 1 });
    }

    return {
      message: `Report cards generated for ${generated.length} students`,
      count: generated.length,
      classId,
      semesterId,
    };
  }

  // ─── Get report card for student ──────────────────────────────────────────
  async getStudentReportCard(schoolId: string, studentId: string, semesterId: string) {
    const card = await this.reportCardRepo.findOne({
      where: { studentId, semesterId, schoolId },
      relations: ['student', 'class', 'semester', 'academicYear'],
    });

    if (!card) throw new NotFoundException('Report card not found. Generate it first.');

    // Get exams and marks for this student/semester
    const exams = await this.examRepo.find({
      where: { schoolId, classId: card.classId, semesterId },
      relations: ['subject', 'examType'],
    });

    const marks = await this.markRepo.find({
      where: { studentId },
      relations: ['exam'],
    });

    // Build subject breakdown
    const subjectMap = new Map<string, any>();
    for (const exam of exams) {
      const mark = marks.find((m) => m.examId === exam.id);
      if (!subjectMap.has(exam.subjectId)) {
        subjectMap.set(exam.subjectId, {
          subject: exam.subject,
          exams: [],
          weightedSum: 0,
          totalWeight: 0,
        });
      }
      const pct = mark
        ? (Number(mark.marksObtained) / Number(exam.totalMarks)) * 100
        : 0;
      const weight = Number(exam.examType.weightPercentage);

      subjectMap.get(exam.subjectId).exams.push({
        examName: exam.name,
        examType: exam.examType.name,
        weight,
        marksObtained: mark?.marksObtained ?? null,
        totalMarks: exam.totalMarks,
        percentage: mark ? Math.round(pct * 100) / 100 : null,
        gradeLetter: mark?.gradeLetter ?? null,
      });

      if (mark) {
        subjectMap.get(exam.subjectId).weightedSum += pct * (weight / 100);
        subjectMap.get(exam.subjectId).totalWeight += weight;
      }
    }

    const subjects = Array.from(subjectMap.values()).map((s) => ({
      subject: s.subject,
      exams: s.exams,
      finalPercentage: s.totalWeight > 0
        ? Math.round((s.weightedSum / s.totalWeight) * 100 * 100) / 100
        : null,
    }));

    return { ...card, subjects };
  }

  // ─── Get all report cards for a class ─────────────────────────────────────
  async getClassReportCards(schoolId: string, classId: string, semesterId: string) {
    return this.reportCardRepo.find({
      where: { schoolId, classId, semesterId },
      relations: ['student'],
      order: { rankInClass: 'ASC' },
    });
  }

  // ─── Add teacher comment ───────────────────────────────────────────────────
  async addComment(
    schoolId: string,
    studentId: string,
    semesterId: string,
    comment: string,
    type: 'homeroom' | 'principal',
  ) {
    const card = await this.reportCardRepo.findOne({ where: { studentId, semesterId, schoolId } });
    if (!card) throw new NotFoundException('Report card not found');

    const update = type === 'homeroom'
      ? { homeroomTeacherComment: comment }
      : { principalComment: comment };

    await this.reportCardRepo.update(card.id, update);
    return { message: 'Comment saved' };
  }

  // ─── Publish report cards ─────────────────────────────────────────────────
  async publishClassReportCards(schoolId: string, classId: string, semesterId: string) {
    const cards = await this.reportCardRepo.find({ where: { schoolId, classId, semesterId } });
    if (cards.length === 0) throw new NotFoundException('No report cards found. Generate first.');

    await this.reportCardRepo.update(
      { schoolId, classId, semesterId },
      { isPublished: true, publishedAt: new Date() },
    );

    return { message: `${cards.length} report cards published` };
  }
}
