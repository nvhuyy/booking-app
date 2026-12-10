import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from './user.js';

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_users_id' })
  id: string;

  @Column({ type: 'varchar', unique: true }) // khai báo explicit db column, ko phụ thuộc auto-infer của reflect-metadata; TODO: thử cấu hìh auto-infer
  email: string;

  // scrypt hash, không bao giờ rời khỏi UsersRepository
  @Column({ type: 'varchar' })
  passwordHash: string;

  @Column('simple-array')
  roles: Role[];

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  emailVerifiedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
