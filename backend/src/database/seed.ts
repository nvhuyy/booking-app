import { readFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import type { INestApplicationContext } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';

import { AppModule } from '../app.module.js';
import { UsersRepository } from '../users/users.repository.js';
import type { Role } from '../users/user.js';
import {
  ServicesRepository,
  type CreateServiceData,
} from '../services/services.repository.js';

// Chỉ dùng cho dev, mật khẩu công khai trong repo nên không được chạy ở production
const SEED_PASSWORD = '123';

const SEED_DATA_DIR = new URL('./seed-data/', import.meta.url);

interface SeedUser {
  role: Role;
  email: string;
}

async function loadSeedData<T>(fileName: string): Promise<T> {
  const raw = await readFile(new URL(fileName, SEED_DATA_DIR), 'utf-8');
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    throw new Error(`File seed-data/${fileName} không phải JSON hợp lệ: ${(err as Error).message}`);
  }
}

function assertServices(data: unknown): asserts data is CreateServiceData[] {
  if (!Array.isArray(data)) throw new Error('services.json phải là một mảng');

  data.forEach((item, i) => {
    const ok =
      typeof item?.name === 'string' &&
      Number.isInteger(item?.basePrice) &&
      item.basePrice >= 0 &&
      Number.isInteger(item?.sessionMinutes) &&
      item.sessionMinutes > 0;
    if (!ok) throw new Error(`services.json[${i}] thiếu hoặc sai kiểu trường bắt buộc`);
  });
}

async function seedUsers(app: INestApplicationContext) {
  // strict: false để không phụ thuộc việc module có export provider hay không
  const users = app.get(UsersRepository, { strict: false });
  const hasher = app.get(PasswordHasher, { strict: false });

  const seedUsers = await loadSeedData<SeedUser[]>('users.json');
  const passwordHash = await hasher.hash(SEED_PASSWORD);

  for (const { role, email } of seedUsers) {
    if (await users.findByEmail(email)) {
      console.log(`[${role}] ${email} đã tồn tại, bỏ qua`);
      continue;
    }

    if (role === 'ADMIN') {
      const { total } = await users.findPage({ role: 'ADMIN', limit: 1 });
      if (total > 0) {
        console.log('[ADMIN] đã có tài khoản quản trị, bỏ qua tài khoản seed');
        continue;
      }
    }

    await users.create(
      email,
      passwordHash,
      [role],
      role === 'CUSTOMER' ? new Date() : null,
    );
    console.log(`[${role}] đã tạo ${email}`);
  }
}

async function seedServices(app: INestApplicationContext) {
  const services = app.get(ServicesRepository, { strict: false });

  const seedServices = await loadSeedData<unknown>('services.json');
  assertServices(seedServices);

  for (const data of seedServices) {
    if (await services.findByName(data.name)) {
      console.log(`[SERVICE] "${data.name}" đã tồn tại, bỏ qua`);
      continue;
    }

    await services.create(data);
    console.log(`[SERVICE] đã tạo "${data.name}"`);
  }
}


async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Không chạy seed dev ở production');
  }

  // tạo Context thuần DI, không mở cổng HTTP đầy đủ như NestFactory.create()
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    await seedUsers(app);
    await seedServices(app);
  } finally {
    await app.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
// TODO: thử cấu hìh cho "seed": "ts-node --esm -r tsconfig-paths/register src/database/seed.ts" thay vì "tsx src/database/seed.ts" bị bỏ qua emitDecoratorMetadata
