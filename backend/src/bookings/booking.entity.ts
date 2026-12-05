import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import { bigintNumberTransformer } from '../database/transformers/bigint-number.transformer.js';
import { UserEntity } from '../users/user.entity.js';
import { ServiceEntity } from '../services/service.entity.js';

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type PaymentConfirmationSource =
  | 'WEBHOOK'
  | 'STAFF';

@Entity('bookings')
@Index('IDX_bookings_customer_id', ['customerId'])
@Index('IDX_bookings_service_start', ['serviceId', 'startTime'])
@Index('IDX_bookings_pending_expiration', ['expiresAt'], {
  where: `"status" = 'PENDING_PAYMENT'`,
})
@Index('IDX_bookings_confirmed_end', ['endTime'], {
  where: `"status" = 'CONFIRMED'`,
})
@Index('UQ_bookings_payment_transaction', ['paymentTransactionId'], {
  unique: true,
  where: `"paymentTransactionId" IS NOT NULL`,
})
export class BookingEntity {
  @PrimaryGeneratedColumn('uuid', {
    primaryKeyConstraintName: 'PK_bookings_id',
  })
  id: string;

  // Relations

  @Column({ type: 'uuid' })
  customerId: string;

  @ManyToOne(() => UserEntity, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({
    name: 'customerId',
    foreignKeyConstraintName: 'FK_bookings_customer_id',
  })
  customer: Relation<UserEntity>;

  @Column({ type: 'uuid' })
  serviceId: string;

  @ManyToOne(() => ServiceEntity, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({
    name: 'serviceId',
    foreignKeyConstraintName: 'FK_bookings_service_id',
  })
  service: Relation<ServiceEntity>;

  // Time

  @Column({ type: 'timestamptz' })
  startTime: Date;

  @Column({ type: 'timestamptz' })
  endTime: Date;

  // Capacity

  @Column({ type: 'int', default: 1 })
  numBookingSlot: number;

  // Snapshot

  @Column({
    type: 'bigint',
    transformer: bigintNumberTransformer,
  })
  priceAtBooking: number;

  @Column({ type: 'int' })
  sessionMinutesAtBooking: number;

  // Status

  @Column({
    type: 'varchar',
    length: 20,
    default: 'PENDING_PAYMENT',
  })
  status: BookingStatus;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  // Payment confirmation information

  @Column({
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  paymentConfirmationSource: PaymentConfirmationSource | null;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  paymentTransactionId: string | null;

  @Column({ type: 'uuid', nullable: true })
  confirmedByStaffId: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  confirmedAt: Date | null;

  // Additional information

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @CreateDateColumn({ type: 'timestamptz' }) // TODO: lỗi nếu để tự sinh thì bị lệch UTC
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
