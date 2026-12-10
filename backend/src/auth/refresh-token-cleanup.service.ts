import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { RefreshTokenFamilyEntity } from './refresh-token-family.entity.js';

@Injectable()
export class RefreshTokenCleanupService {
  constructor(
    @InjectRepository(RefreshTokenFamilyEntity)
    private readonly families: Repository<RefreshTokenFamilyEntity>,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async deleteExpiredFamilies(): Promise<void> {
    await this.families
      .createQueryBuilder()
      .delete()
      .where('"expiresAt" <= NOW()')
      .execute();
  }
}
