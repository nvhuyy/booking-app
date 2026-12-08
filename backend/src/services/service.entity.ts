import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { bigintNumberTransformer } from '../database/transformers/bigint-number.transformer.js';

@Entity('services')
export class ServiceEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_services_id' })
  id: string;

  // @Column()
  // status: Status;

  @Column({ type: 'varchar', length: 500, nullable: true })
  thumbnailUrl: string | null;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'bigint', default: 0, transformer: bigintNumberTransformer })
  basePrice: number; // pg trả bigint dạng string

  @Column({ type: 'int' })
  sessionMinutes: number;

  // @Column({ type: 'int', default: 15 })
  // paymentHoldMinutes: number; // thời gian giữ chỗ chờ thanh toán (phút)

  @Column({ type: 'int', default: 1 })
  capacity: number; // maxSlot

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  // @Column({ type: 'int', default: 0 })
  // bufferMinutes: number; // thời gian nghỉ giữa 2 lượt dvụ

  @CreateDateColumn()
  createdAt: Date;

  // @Index('UQ_services_slug', { unique: true })
  // @Column({ type: 'varchar', length: 220 })
  // slug: string; // dạng hiện trên url một cách thân thiện của name
}
