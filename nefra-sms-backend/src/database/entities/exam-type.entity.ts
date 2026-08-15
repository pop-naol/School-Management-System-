import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn,
  ManyToOne, JoinColumn, Unique,
} from 'typeorm';
import { School } from './school.entity';

@Entity('exam_types')
@Unique(['schoolId', 'name'])
export class ExamType {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'school_id', type: 'uuid' })
  schoolId: string;

  @ManyToOne(() => School, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'school_id' })
  school: School;

  @Column({ length: 100 })
  name: string; // e.g. 'Assignment', 'Quiz', 'Mid Exam', 'Final Exam'

  @Column({ name: 'weight_percentage', type: 'decimal', precision: 5, scale: 2 })
  weightPercentage: number; // e.g. 10.00, 30.00, 50.00

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
