import { MigrationInterface, QueryRunner } from "typeorm";

export class InitSchema1796366356886 implements MigrationInterface {
    name = 'InitSchema1796366356886'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "description" text`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "services" DROP COLUMN IF EXISTS "description"`);
    }

}
