import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SchoolController } from './school.controller';
import { SchoolService } from './school.service';
import { School } from '../../database/entities/school.entity';
import { AcademicYear } from '../../database/entities/academic-year.entity';
import { Semester } from '../../database/entities/semester.entity';
import { Grade } from '../../database/entities/grade.entity';
import { Section } from '../../database/entities/section.entity';
import { Subject } from '../../database/entities/subject.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([School, AcademicYear, Semester, Grade, Section, Subject]),
  ],
  controllers: [SchoolController],
  providers: [SchoolService],
  exports: [SchoolService],
})
export class SchoolModule {}
