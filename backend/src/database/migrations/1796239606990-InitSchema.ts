import { MigrationInterface, QueryRunner } from "typeorm";

export class InitSchema1796239606990 implements MigrationInterface {
    name = 'InitSchema1796239606990'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "services" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "thumbnailUrl" character varying(500), "name" character varying(200) NOT NULL, "basePrice" bigint NOT NULL DEFAULT '0', "sessionMinutes" integer NOT NULL, "capacity" integer NOT NULL DEFAULT '1', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_services_id" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "services"`);
    }

}
