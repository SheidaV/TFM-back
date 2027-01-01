import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAccommodationProposalType1765500000000 implements MigrationInterface {
  name = 'AddAccommodationProposalType1765500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE proposals DROP CONSTRAINT "CHK_proposals_type"',
    );
    await queryRunner.query(
      `ALTER TABLE proposals ADD CONSTRAINT "CHK_proposals_type" CHECK ("type" IN ('activity', 'restaurant', 'accommodation'))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM proposals WHERE "type" = 'accommodation'`,
    );
    await queryRunner.query(
      'ALTER TABLE proposals DROP CONSTRAINT "CHK_proposals_type"',
    );
    await queryRunner.query(
      `ALTER TABLE proposals ADD CONSTRAINT "CHK_proposals_type" CHECK ("type" IN ('activity', 'restaurant'))`,
    );
  }
}
