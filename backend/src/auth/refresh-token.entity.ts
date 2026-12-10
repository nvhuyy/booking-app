import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';

import { RefreshTokenFamilyEntity } from './refresh-token-family.entity.js';

@Entity('refresh_tokens')
@Index('IDX_refresh_tokens_family_id', ['familyId'])
export class RefreshTokenEntity {
  @PrimaryColumn({ type: 'varchar', length: 43 })
  id: string;

  @Column({ type: 'varchar', length: 22 })
  familyId: string;

  @Column({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  usedAt: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  claims: Record<string, unknown> | null;

  @ManyToOne(() => RefreshTokenFamilyEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'familyId', referencedColumnName: 'id' })
  family: RefreshTokenFamilyEntity;
}
