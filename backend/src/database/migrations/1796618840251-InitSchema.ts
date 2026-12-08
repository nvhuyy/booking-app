import { MigrationInterface, QueryRunner } from "typeorm";

export class InitSchema1796618840251 implements MigrationInterface {
    name = 'InitSchema1796618840251'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "email" character varying NOT NULL, "passwordHash" character varying NOT NULL, "roles" text NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_users_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "services" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "thumbnailUrl" character varying(500), "name" character varying(200) NOT NULL, "basePrice" bigint NOT NULL DEFAULT '0', "sessionMinutes" integer NOT NULL, "capacity" integer NOT NULL DEFAULT '1', "description" text, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_services_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "bookings" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "customerId" uuid NOT NULL, "serviceId" uuid NOT NULL, "startTime" TIMESTAMP WITH TIME ZONE NOT NULL, "endTime" TIMESTAMP WITH TIME ZONE NOT NULL, "numBookingSlot" integer NOT NULL DEFAULT '1', "priceAtBooking" bigint NOT NULL, "sessionMinutesAtBooking" integer NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'PENDING_PAYMENT', "expiresAt" TIMESTAMP WITH TIME ZONE, "paymentConfirmationSource" character varying(20), "paymentTransactionId" character varying(100), "confirmedByStaffId" uuid, "confirmedAt" TIMESTAMP WITH TIME ZONE, "note" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_bookings_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_bookings_payment_transaction" ON "bookings"  ("paymentTransactionId") WHERE "paymentTransactionId" IS NOT NULL`);
        await queryRunner.query(`CREATE INDEX "IDX_bookings_confirmed_end" ON "bookings"  ("endTime") WHERE "status" = 'CONFIRMED'`);
        await queryRunner.query(`CREATE INDEX "IDX_bookings_pending_expiration" ON "bookings"  ("expiresAt") WHERE "status" = 'PENDING_PAYMENT'`);
        await queryRunner.query(`CREATE INDEX "IDX_bookings_service_start" ON "bookings"  ("serviceId", "startTime") `);
        await queryRunner.query(`CREATE INDEX "IDX_bookings_customer_id" ON "bookings"  ("customerId") `);
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_bookings_customer_id" FOREIGN KEY ("customerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_bookings_service_id" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "FK_bookings_service_id"`);
        await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "FK_bookings_customer_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_bookings_customer_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_bookings_service_start"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_bookings_pending_expiration"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_bookings_confirmed_end"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_bookings_payment_transaction"`);
        await queryRunner.query(`DROP TABLE "bookings"`);
        await queryRunner.query(`DROP TABLE "services"`);
        await queryRunner.query(`DROP TABLE "users"`);
    }

}
