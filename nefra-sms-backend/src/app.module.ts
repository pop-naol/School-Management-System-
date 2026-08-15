import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { SchoolModule } from './modules/school/school.module';
import { TeachersModule } from './modules/teachers/teachers.module';
import { StudentsModule } from './modules/students/students.module';
import { ClassesModule } from './modules/classes/classes.module';
import { AuditModule } from './modules/audit/audit.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { MarksModule } from './modules/marks/marks.module';
import { ReportCardsModule } from './modules/report-cards/report-cards.module';
import { AnnouncementsModule } from './modules/announcements/announcements.module';

@Module({
  imports: [
    // Config — load .env globally
    ConfigModule.forRoot({ isGlobal: true }),

    // Database connection
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get<string>('DB_USERNAME', 'postgres'),
        password: config.get<string>('DB_PASSWORD', ''),
        database: config.get<string>('DB_NAME', 'nefra_sms'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: false, // always false — we use schema.sql
        logging: config.get<string>('NODE_ENV') === 'development',
        ssl: config.get<string>('NODE_ENV') === 'production'
          ? { rejectUnauthorized: false }
          : false,
      }),
    }),

    // Feature modules
    AuthModule,
    UsersModule,
    SchoolModule,
    TeachersModule,
    StudentsModule,
    ClassesModule,
    AuditModule,
    AttendanceModule,
    MarksModule,
    ReportCardsModule,
    AnnouncementsModule,
  ],
})
export class AppModule {}
