import { join } from 'node:path';
import type { ConfigService } from '@nestjs/config';
import type { DataSourceOptions } from 'typeorm';
import { UserEntity } from '../users/user.entity.js';
import { ServiceEntity } from '../services/service.entity.js';
import { BookingEntity } from '../bookings/booking.entity.js';
import { PasswordResetTokenEntity } from '../auth/password-reset-token.entity.js';
import { RefreshTokenFamilyEntity } from '../auth/refresh-token-family.entity.js';
import { RefreshTokenEntity } from '../auth/refresh-token.entity.js';

export const databaseOptions = (
  configService?: ConfigService,
): DataSourceOptions => {
  // linh hoạt cho cả 2 TH trog DI tree và chạy lệnh migration
  const getVal = (key: string): string | undefined =>
    configService ? configService.get<string>(key) : process.env[key];

  const rawPort = getVal('DB_PORT');
  const port = Number(rawPort) //: 5432;

  return {
    type: 'postgres',
    host: getVal('DB_HOST') ?? 'localhost',
    port: port, // Number.isNaN(port) ? 5432 : port,
    username: getVal('DB_USERNAME'),
    password: getVal('DB_PASSW'),
    database: getVal('DB_NAME'),

    // gen_random_uuid() có sẵn từ Postgres 13, không cần extension uuid-ossp
    uuidExtension: 'pgcrypto',

    // Thêm entity mới vào đây để CLI nhìn thấy khi generate migration
    entities: [
      UserEntity,
      ServiceEntity,
      BookingEntity,
      PasswordResetTokenEntity,
      RefreshTokenEntity,
      RefreshTokenFamilyEntity,
    ],

    // Khớp cả .ts (CLI/dev) lẫn .js (build). Cần Node >= 20.11 cho import.meta.dirname
    migrations: [join(import.meta.dirname, 'migrations', '*.{ts,js}')],
    migrationsTableName: 'migrations',

    synchronize: false, // tắt hẳn để schema chỉ đổi qua migration
  };
};
