import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Class } from '../../database/entities/class.entity';
import { ClassStudent } from '../../database/entities/class-student.entity';
import { ClassSubject } from '../../database/entities/class-subject.entity';
import { CreateClassDto, AssignStudentDto, AssignSubjectDto } from './dto/create-class.dto';

@Injectable()
export class ClassesService {
  constructor(
    @InjectRepository(Class) private readonly classRepo: Repository<Class>,
    @InjectRepository(ClassStudent) private readonly classStudentRepo: Repository<ClassStudent>,
    @InjectRepository(ClassSubject) private readonly classSubjectRepo: Repository<ClassSubject>,
  ) {}

  async create(schoolId: string, dto: CreateClassDto) {
    const cls = this.classRepo.create({ ...dto, schoolId });
    return this.classRepo.save(cls);
  }

  async findAll(schoolId: string, academicYearId?: string) {
    const where: any = { schoolId };
    if (academicYearId) where.academicYearId = academicYearId;

    return this.classRepo.find({
      where,
      relations: ['grade', 'section', 'academicYear', 'homeroomTeacher', 'homeroomTeacher.user'],
      order: { name: 'ASC' },
    });
  }

  async findOne(schoolId: string, id: string) {
    const cls = await this.classRepo.findOne({
      where: { id, schoolId },
      relations: ['grade', 'section', 'academicYear', 'homeroomTeacher', 'homeroomTeacher.user'],
    });
    if (!cls) throw new NotFoundException('Class not found');
    return cls;
  }

  // ─── Students in class ───────────────────────────────────────────────────────

  async assignStudent(schoolId: string, classId: string, dto: AssignStudentDto) {
    await this.findOne(schoolId, classId);

    const exists = await this.classStudentRepo.findOne({
      where: { classId, studentId: dto.studentId },
    });
    if (exists) throw new ConflictException('Student already assigned to this class');

    const enrollment = this.classStudentRepo.create({
      classId,
      studentId: dto.studentId,
      enrollmentDate: new Date().toISOString().split('T')[0],
    });

    return this.classStudentRepo.save(enrollment);
  }

  async getClassStudents(schoolId: string, classId: string) {
    await this.findOne(schoolId, classId);
    return this.classStudentRepo.find({
      where: { classId },
      relations: ['student'],
      order: { student: { lastName: 'ASC' } },
    });
  }

  // ─── Subjects in class ───────────────────────────────────────────────────────

  async assignSubject(schoolId: string, classId: string, dto: AssignSubjectDto) {
    await this.findOne(schoolId, classId);

    const exists = await this.classSubjectRepo.findOne({
      where: { classId, subjectId: dto.subjectId, semesterId: dto.semesterId },
    });
    if (exists) throw new ConflictException('Subject already assigned for this semester');

    const assignment = this.classSubjectRepo.create({ classId, ...dto });
    return this.classSubjectRepo.save(assignment);
  }

  async getClassSubjects(schoolId: string, classId: string) {
    await this.findOne(schoolId, classId);
    return this.classSubjectRepo.find({
      where: { classId },
      relations: ['subject', 'teacher', 'teacher.user', 'semester'],
    });
  }

  // ─── Teacher's classes ───────────────────────────────────────────────────────

  async getTeacherClasses(teacherId: string) {
    const assignments = await this.classSubjectRepo.find({
      where: { teacherId },
      relations: ['class', 'class.grade', 'class.section', 'subject', 'semester'],
    });
    return assignments;
  }
}
