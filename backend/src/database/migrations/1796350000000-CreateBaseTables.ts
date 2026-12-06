import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBaseTables1796350000000 implements MigrationInterface {
  name = 'CreateBaseTables1796350000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" character varying NOT NULL,
        "passwordHash" character varying NOT NULL,
        "roles" text NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "services" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "thumbnailUrl" character varying(500),
        "name" character varying(200) NOT NULL,
        "basePrice" bigint NOT NULL DEFAULT '0',
        "sessionMinutes" integer NOT NULL,
        "capacity" integer NOT NULL DEFAULT '1',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_services_id" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(): Promise<void> {
    throw new Error(
      'Cannot safely revert the baseline schema because these tables may predate this migration.',
    );
  }
}
