import { Injectable } from '@nestjs/common';
import { AuthenticationStorage } from '@nestjs/authentication';
import type {
  RefreshTokenRecord,
  RefreshTokenStore,
} from '@nestjs/authentication';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { RefreshTokenFamilyEntity } from './refresh-token-family.entity.js';
import { RefreshTokenEntity } from './refresh-token.entity.js';

@Injectable()
export class RefreshTokenStoreService implements RefreshTokenStore {
  constructor(
    @InjectRepository(RefreshTokenEntity)
    private readonly tokens: Repository<RefreshTokenEntity>,
    @InjectRepository(RefreshTokenFamilyEntity)
    private readonly families: Repository<RefreshTokenFamilyEntity>,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const token = await this.tokens.findOne({
      where: { id },
      relations: { family: true },
    });
    if (!token) {
      return undefined;
    }

    return {
      id: token.id,
      familyId: token.familyId,
      userId: token.family.userId,
      createdAt: token.createdAt,
      expiresAt: token.expiresAt,
      familyExpiresAt: token.family.expiresAt,
      ...(token.usedAt && { usedAt: token.usedAt }),
      ...(token.claims && { claims: token.claims }),
    };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.families
      .createQueryBuilder()
      .insert()
      .values({
        id: record.familyId,
        userId: record.userId,
        expiresAt: record.familyExpiresAt,
      })
      .orIgnore()
      .execute();

    await this.tokens.save(
      this.tokens.create({
        id: record.id,
        familyId: record.familyId,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
        usedAt: record.usedAt ?? null,
        claims: record.claims ?? null,
      }),
    );
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const result = await this.tokens.update(
      { id, usedAt: IsNull() },
      { usedAt: at },
    );
    return result.affected === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.families.update({ id: familyId }, { revoked: true });
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const family = await this.families.findOne({
      where: { id: familyId },
      select: { revoked: true },
    });
    return family?.revoked ?? false;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.families.update({ userId }, { revoked: true });
  }
}
