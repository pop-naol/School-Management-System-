import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Teacher } from '../../database/entities/teacher.entity';
import { User } from '../../database/entities/user.entity';
import { Role, RoleName } from '../../database/entities/role.entity';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class TeachersService {
  constructor(
    @InjectRepository(Teacher) private readonly teacherRepo: Repository<Teacher>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    private readonly auditService: AuditService,
  ) {}

  async create(schoolId: string, dto: CreateTeacherDto, adminUserId: string) {
    // Check email uniqueness
    const exists = await this.userRepo.findOne({ where: { email: dto.email.toLowerCase() } });
    if (exists) throw new ConflictException('Email already in use');

    const role = await this.roleRepo.findOne({ where: { name: RoleName.TEACHER } });
    const passwordHash = await bcrypt.hash(dto.password, 12);

    // Create user account
    const user = await this.userRepo.save(
      this.userRepo.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email.toLowerCase(),
        passwordHash,
        gender: dto.gender,
        phone: dto.phone,
        roleId: role.id,
        schoolId,
      }),
    );

    // Create teacher profile
    const teacher = await this.teacherRepo.save(
      this.teacherRepo.create({
        schoolId,
        userId: user.id,
        employeeId: dto.employeeId,
        qualification: dto.qualification,
        specialization: dto.specialization,
        employmentDate: dto.employmentDate,
        address: dto.address,
      }),
    );

    await this.auditService.log({
      schoolId,
      userId: adminUserId,
      action: 'CREATE_TEACHER',
      entityType: 'teacher',
      entityId: teacher.id,
      newValues: { email: user.email, name: `${user.firstName} ${user.lastName}` },
    });

    return this.findOne(schoolId, teacher.id);
  }

  async findAll(schoolId: string, pagination: PaginationDto) {
    const [data, total] = await this.teacherRepo.findAndCount({
      where: { schoolId },
      relations: ['user', 'user.role'],
      skip: pagination.skip,
      take: pagination.limit,
      order: { createdAt: 'DESC' },
    });

    return paginate(data, total, pagination);
  }

  async findOne(schoolId: string, id: string) {
    const teacher = await this.teacherRepo.findOne({
      where: { id, schoolId },
      relations: ['user', 'user.role'],
    });
    if (!teacher) throw new NotFoundException('Teacher not found');
    return teacher;
  }

  async update(schoolId: string, id: string, dto: Partial<CreateTeacherDto>, adminUserId: string) {
    const teacher = await this.findOne(schoolId, id);

    // Update teacher profile fields
    const { firstName, lastName, email, password, gender, phone, ...teacherFields } = dto;
    await this.teacherRepo.update(id, teacherFields);

    // Update user fields if provided
    const userUpdates: any = {};
    if (firstName) userUpdates.firstName = firstName;
    if (lastName) userUpdates.lastName = lastName;
    if (phone) userUpdates.phone = phone;
    if (password) userUpdates.passwordHash = await bcrypt.hash(password, 12);

    if (Object.keys(userUpdates).length > 0) {
      await this.userRepo.update(teacher.userId, userUpdates);
    }

    await this.auditService.log({
      schoolId,
      userId: adminUserId,
      action: 'UPDATE_TEACHER',
      entityType: 'teacher',
      entityId: id,
    });

    return this.findOne(schoolId, id);
  }

  async remove(schoolId: string, id: string, adminUserId: string) {
    const teacher = await this.findOne(schoolId, id);
    await this.teacherRepo.softDelete(id);

    await this.auditService.log({
      schoolId,
      userId: adminUserId,
      action: 'DELETE_TEACHER',
      entityType: 'teacher',
      entityId: id,
    });

    return { message: 'Teacher deleted' };
  }
}
