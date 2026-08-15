import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportCardsController } from './report-cards.controller';
import { ReportCardsService } from './report-cards.service';
import { ReportCard } from '../../database/entities/report-card.entity';
import { Exam } from '../../database/entities/exam.entity';
import { Mark } from '../../database/entities/mark.entity';
import { ClassStudent } from '../../database/entities/class-student.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ReportCard, Exam, Mark, ClassStudent])],
  controllers: [ReportCardsController],
  providers: [ReportCardsService],
  exports: [ReportCardsService],
})
export class ReportCardsModule {}
