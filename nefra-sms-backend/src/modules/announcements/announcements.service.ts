import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Announcement, TargetAudience } from '../../database/entities/announcement.entity';

export class CreateAnnouncementDto {
  title: string;
  content: string;
  targetAudience?: TargetAudience;
  expiresAt?: string;
}

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectRepository(Announcement)
    private readonly repo: Repository<Announcement>,
  ) {}

  async create(schoolId: string, userId: string, dto: CreateAnnouncementDto) {
    const ann = this.repo.create({
      schoolId,
      createdBy: userId,
      title: dto.title,
      content: dto.content,
      targetAudience: dto.targetAudience ?? TargetAudience.ALL,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
    });
    return this.repo.save(ann);
  }

  async findAll(schoolId: string, publishedOnly = false) {
    const qb = this.repo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.author', 'author')
      .where('a.school_id = :schoolId', { schoolId })
      .orderBy('a.created_at', 'DESC');

    if (publishedOnly) qb.andWhere('a.is_published = true');

    return qb.getMany();
  }

  async findOne(schoolId: string, id: string) {
    const ann = await this.repo.findOne({
      where: { id, schoolId },
      relations: ['author'],
    });
    if (!ann) throw new NotFoundException('Announcement not found');
    return ann;
  }

  async update(schoolId: string, id: string, dto: Partial<CreateAnnouncementDto>) {
    await this.findOne(schoolId, id);
    await this.repo.update(id, dto);
    return this.findOne(schoolId, id);
  }

  async publish(schoolId: string, id: string) {
    await this.findOne(schoolId, id);
    await this.repo.update(id, { isPublished: true, publishedAt: new Date() });
    return { message: 'Announcement published' };
  }

  async remove(schoolId: string, id: string) {
    const ann = await this.findOne(schoolId, id);
    await this.repo.remove(ann);
    return { message: 'Announcement deleted' };
  }
}
