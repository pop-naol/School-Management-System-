import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MarksController } from './marks.controller';
import { MarksService } from './marks.service';
import { ExamType } from '../../database/entities/exam-type.entity';
import { Exam } from '../../database/entities/exam.entity';
import { Mark } from '../../database/entities/mark.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ExamType, Exam, Mark])],
  controllers: [MarksController],
  providers: [MarksService],
  exports: [MarksService],
})
export class MarksModule {}
