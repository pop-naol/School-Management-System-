import {
  Injectable, NotFoundException, ConflictException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../database/entities/user.entity';
import { Role, RoleName } from '../../database/entities/role.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateUserDto, createdByUserId: string) {
    // Check email uniqueness
    const exists = await this.userRepo.findOne({ where: { email: dto.email.toLowerCase() } });
    if (exists) throw new ConflictException('Email already in use');

    // Find role
    const role = await this.roleRepo.findOne({ where: { name: dto.roleName } });
    if (!role) throw new BadRequestException(`Role '${dto.roleName}' not found`);

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = this.userRepo.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email.toLowerCase(),
      passwordHash,
      gender: dto.gender,
      phone: dto.phone,
      roleId: role.id,
      schoolId: dto.schoolId ?? null,
    });

    const saved = await this.userRepo.save(user);

    await this.auditService.log({
      schoolId: dto.schoolId,
      userId: createdByUserId,
      action: 'CREATE_USER',
      entityType: 'user',
      entityId: saved.id,
      newValues: { email: saved.email, role: dto.roleName },
    });

    return this.findOne(saved.id);
  }

  async findAll(schoolId: string, pagination: PaginationDto) {
    const [data, total] = await this.userRepo.findAndCount({
      where: { schoolId },
      relations: ['role'],
      skip: pagination.skip,
      take: pagination.limit,
      order: { createdAt: 'DESC' },
    });

    return paginate(data, total, pagination);
  }

  async findOne(id: string) {
    const user = await this.userRepo.findOne({
      where: { id },
      relations: ['role', 'school'],
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async deactivate(id: string, adminUserId: string) {
    const user = await this.findOne(id);
    await this.userRepo.update(id, { isActive: false });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: adminUserId,
      action: 'DEACTIVATE_USER',
      entityType: 'user',
      entityId: id,
    });

    return { message: 'User deactivated' };
  }

  async activate(id: string, adminUserId: string) {
    const user = await this.findOne(id);
    await this.userRepo.update(id, { isActive: true });

    await this.auditService.log({
      schoolId: user.schoolId,
      userId: adminUserId,
      action: 'ACTIVATE_USER',
      entityType: 'user',
      entityId: id,
    });

    return { message: 'User activated' };
  }
}
