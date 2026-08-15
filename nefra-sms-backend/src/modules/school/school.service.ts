import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { School } from '../../database/entities/school.entity';
import { AcademicYear } from '../../database/entities/academic-year.entity';
import { Semester } from '../../database/entities/semester.entity';
import { Grade } from '../../database/entities/grade.entity';
import { Section } from '../../database/entities/section.entity';
import { Subject } from '../../database/entities/subject.entity';
import {
  CreateAcademicYearDto, CreateSemesterDto,
  CreateGradeDto, CreateSectionDto, CreateSubjectDto,
} from './dto/create-academic-year.dto';
import { CreateSchoolDto } from './dto/create-school.dto';

@Injectable()
export class SchoolService {
  constructor(
    @InjectRepository(School) private readonly schoolRepo: Repository<School>,
    @InjectRepository(AcademicYear) private readonly yearRepo: Repository<AcademicYear>,
    @InjectRepository(Semester) private readonly semesterRepo: Repository<Semester>,
    @InjectRepository(Grade) private readonly gradeRepo: Repository<Grade>,
    @InjectRepository(Section) private readonly sectionRepo: Repository<Section>,
    @InjectRepository(Subject) private readonly subjectRepo: Repository<Subject>,
  ) {}

  // ─── School ─────────────────────────────────────────────────────────────────

  async createSchool(dto: CreateSchoolDto) {
    const school = this.schoolRepo.create(dto);
    return this.schoolRepo.save(school);
  }

  async getSchool(schoolId: string) {
    const school = await this.schoolRepo.findOne({ where: { id: schoolId } });
    if (!school) throw new NotFoundException('School not found');
    return school;
  }

  async updateSchool(schoolId: string, dto: Partial<CreateSchoolDto>) {
    await this.getSchool(schoolId);
    await this.schoolRepo.update(schoolId, dto);
    return this.getSchool(schoolId);
  }

  // ─── Academic Years ──────────────────────────────────────────────────────────

  async createAcademicYear(schoolId: string, dto: CreateAcademicYearDto) {
    const year = this.yearRepo.create({ ...dto, schoolId });
    return this.yearRepo.save(year);
  }

  async getAcademicYears(schoolId: string) {
    return this.yearRepo.find({ where: { schoolId }, order: { name: 'DESC' } });
  }

  async activateAcademicYear(schoolId: string, yearId: string) {
    // Deactivate all
    await this.yearRepo.update({ schoolId }, { isActive: false });
    // Activate selected
    await this.yearRepo.update({ id: yearId, schoolId }, { isActive: true });
    return this.yearRepo.findOne({ where: { id: yearId } });
  }

  // ─── Semesters ───────────────────────────────────────────────────────────────

  async createSemester(schoolId: string, dto: CreateSemesterDto) {
    const semester = this.semesterRepo.create({ ...dto, schoolId });
    return this.semesterRepo.save(semester);
  }

  async getSemesters(schoolId: string, academicYearId?: string) {
    const where: any = { schoolId };
    if (academicYearId) where.academicYearId = academicYearId;
    return this.semesterRepo.find({ where, relations: ['academicYear'] });
  }

  // ─── Grades ──────────────────────────────────────────────────────────────────

  async createGrade(schoolId: string, dto: CreateGradeDto) {
    const grade = this.gradeRepo.create({ ...dto, schoolId });
    return this.gradeRepo.save(grade);
  }

  async getGrades(schoolId: string) {
    return this.gradeRepo.find({ where: { schoolId }, order: { level: 'ASC' } });
  }

  // ─── Sections ────────────────────────────────────────────────────────────────

  async createSection(schoolId: string, dto: CreateSectionDto) {
    const section = this.sectionRepo.create({ ...dto, schoolId });
    return this.sectionRepo.save(section);
  }

  async getSections(schoolId: string, gradeId?: string) {
    const where: any = { schoolId };
    if (gradeId) where.gradeId = gradeId;
    return this.sectionRepo.find({ where, relations: ['grade'], order: { name: 'ASC' } });
  }

  // ─── Subjects ────────────────────────────────────────────────────────────────

  async createSubject(schoolId: string, dto: CreateSubjectDto) {
    const subject = this.subjectRepo.create({ ...dto, schoolId });
    return this.subjectRepo.save(subject);
  }

  async getSubjects(schoolId: string) {
    return this.subjectRepo.find({ where: { schoolId }, order: { name: 'ASC' } });
  }

  async deleteSubject(schoolId: string, subjectId: string) {
    const subject = await this.subjectRepo.findOne({ where: { id: subjectId, schoolId } });
    if (!subject) throw new NotFoundException('Subject not found');
    await this.subjectRepo.remove(subject);
    return { message: 'Subject deleted' };
  }
}
