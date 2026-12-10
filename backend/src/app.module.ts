import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { ScheduleModule } from '@nestjs/schedule';

import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { databaseOptions } from './database/database.config.js';
import { ServicesModule } from './services/services.module.js';
import { BookingsModule } from './bookings/bookings.module.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: path.resolve(__dirname, '../../.env'),
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        ...databaseOptions(configService),
        autoLoadEntities: true, // entity nào có forFeature() sẽ tự được nạp
        // synchronize: process.env.NODE_ENV !== 'production', // production dùng migration
        // Dev: true cho tiện. Production nhiều instance: để false, chạy migration:run ở bước deploy
        // migrationsRun: process.env.DB_MIGRATIONS_RUN === 'true',
      }),
    }),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        accessToken: {
          key: configService.getOrThrow<string>('JWT_SECRET'),
          issuer: 'https://api.example.com',
          audience: 'web-app',
          ttl: '10m',
        },
      }),
    }),
    AuthorizationModule.forRoot(),
    ScheduleModule.forRoot(),
    AuthModule,
    UsersModule,
    ServicesModule,
    BookingsModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule { }
