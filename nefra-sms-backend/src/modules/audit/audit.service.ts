import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../../database/entities/audit-log.entity';

export interface AuditLogDto {
  schoolId?: string;
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog) private readonly auditRepo: Repository<AuditLog>,
  ) {}

  async log(dto: AuditLogDto): Promise<void> {
    const log = this.auditRepo.create({
      schoolId: dto.schoolId,
      userId: dto.userId,
      action: dto.action,
      entityType: dto.entityType,
      entityId: dto.entityId,
      oldValues: dto.oldValues,
      newValues: dto.newValues,
      ipAddress: dto.ipAddress,
    });
    await this.auditRepo.save(log);
  }

  async findBySchool(schoolId: string, limit = 50) {
    return this.auditRepo.find({
      where: { schoolId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }
}
