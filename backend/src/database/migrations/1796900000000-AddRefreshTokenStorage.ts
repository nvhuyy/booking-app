import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRefreshTokenStorage1796900000000 implements MigrationInterface {
  name = 'AddRefreshTokenStorage1796900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "refresh_token_families" ("id" character varying(22) NOT NULL, "userId" uuid NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "revoked" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_refresh_token_families_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_refresh_token_families_user_id" ON "refresh_token_families" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_refresh_token_families_expires_at" ON "refresh_token_families" ("expiresAt")`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_token_families" ADD CONSTRAINT "FK_refresh_token_families_user_id" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE TABLE "refresh_tokens" ("id" character varying(43) NOT NULL, "familyId" character varying(22) NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "usedAt" TIMESTAMP WITH TIME ZONE, "claims" jsonb, CONSTRAINT "PK_refresh_tokens_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_refresh_tokens_family_id" ON "refresh_tokens" ("familyId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_refresh_tokens_family_id" FOREIGN KEY ("familyId") REFERENCES "refresh_token_families"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_refresh_tokens_family_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_refresh_tokens_family_id"`,
    );
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    await queryRunner.query(
      `ALTER TABLE "refresh_token_families" DROP CONSTRAINT "FK_refresh_token_families_user_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_refresh_token_families_expires_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_refresh_token_families_user_id"`,
    );
    await queryRunner.query(`DROP TABLE "refresh_token_families"`);
  }
}
