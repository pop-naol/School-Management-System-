import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassesController } from './classes.controller';
import { ClassesService } from './classes.service';
import { Class } from '../../database/entities/class.entity';
import { ClassStudent } from '../../database/entities/class-student.entity';
import { ClassSubject } from '../../database/entities/class-subject.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Class, ClassStudent, ClassSubject])],
  controllers: [ClassesController],
  providers: [ClassesService],
  exports: [ClassesService],
})
export class ClassesModule {}
