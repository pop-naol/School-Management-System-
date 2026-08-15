import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Student } from '../../database/entities/student.entity';
import { CreateStudentDto } from './dto/create-student.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class StudentsService {
  constructor(
    @InjectRepository(Student) private readonly studentRepo: Repository<Student>,
    private readonly auditService: AuditService,
  ) {}

  async create(schoolId: string, dto: CreateStudentDto, registrarId: string) {
    // Auto-generate student ID if not provided
    const studentIdNumber = dto.studentIdNumber ?? await this.generateStudentId(schoolId);

    const student = await this.studentRepo.save(
      this.studentRepo.create({
        schoolId,
        firstName: dto.firstName,
        lastName: dto.lastName,
        gender: dto.gender,
        dateOfBirth: dto.dateOfBirth,
        studentIdNumber,
        address: dto.address,
        enrollmentDate: dto.enrollmentDate ?? new Date().toISOString().split('T')[0],
      }),
    );

    await this.auditService.log({
      schoolId,
      userId: registrarId,
      action: 'CREATE_STUDENT',
      entityType: 'student',
      entityId: student.id,
      newValues: { name: `${student.firstName} ${student.lastName}`, studentIdNumber },
    });

    return student;
  }

  async findAll(schoolId: string, pagination: PaginationDto, search?: string) {
    const qb = this.studentRepo
      .createQueryBuilder('s')
      .where('s.school_id = :schoolId', { schoolId })
      .andWhere('s.deleted_at IS NULL')
      .orderBy('s.last_name', 'ASC')
      .skip(pagination.skip)
      .take(pagination.limit);

    if (search) {
      qb.andWhere(
        '(LOWER(s.first_name) LIKE :q OR LOWER(s.last_name) LIKE :q OR s.student_id_number LIKE :q)',
        { q: `%${search.toLowerCase()}%` },
      );
    }

    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, pagination);
  }

  async findOne(schoolId: string, id: string) {
    const student = await this.studentRepo.findOne({ where: { id, schoolId } });
    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  async update(schoolId: string, id: string, dto: Partial<CreateStudentDto>, userId: string) {
    const student = await this.findOne(schoolId, id);
    const old = { ...student };

    const { parentFirstName, parentLastName, parentPhone, parentEmail, parentRelationship, ...fields } = dto;
    await this.studentRepo.update(id, fields);

    await this.auditService.log({
      schoolId,
      userId,
      action: 'UPDATE_STUDENT',
      entityType: 'student',
      entityId: id,
      oldValues: old,
      newValues: fields,
    });

    return this.findOne(schoolId, id);
  }

  async remove(schoolId: string, id: string, userId: string) {
    await this.findOne(schoolId, id);
    await this.studentRepo.softDelete(id);

    await this.auditService.log({
      schoolId, userId,
      action: 'DELETE_STUDENT',
      entityType: 'student',
      entityId: id,
    });

    return { message: 'Student record deleted' };
  }

  private async generateStudentId(schoolId: string): Promise<string> {
    const count = await this.studentRepo.count({ where: { schoolId } });
    const year = new Date().getFullYear();
    return `STU-${year}-${String(count + 1).padStart(4, '0')}`;
  }
}
