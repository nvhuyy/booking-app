import { config } from 'dotenv';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { databaseOptions } from './database.config.js';

config({ path: resolve(import.meta.dirname, '../../../.env') });

// Không truyền ConfigService mà đọc từ process.env đã load bởi dotenv vì lệnh migration không trong DI tree
export default new DataSource(databaseOptions());
