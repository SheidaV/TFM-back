import { MigrationInterface, QueryRunner, TableCheck } from 'typeorm';

// votes from 1/-1 to the 1-5 scale
export class ChangeVoteScale1764800000000 implements MigrationInterface {
  name = 'ChangeVoteScale1764800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropCheckConstraint('votes', 'CHK_votes_value');
    await queryRunner.query(
      'UPDATE votes SET value = CASE WHEN value = 1 THEN 5 ELSE 1 END',
    );
    await queryRunner.createCheckConstraint(
      'votes',
      new TableCheck({
        name: 'CHK_votes_value',
        expression: '"value" IN (1, 3, 5)',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropCheckConstraint('votes', 'CHK_votes_value');
    await queryRunner.query(
      'UPDATE votes SET value = CASE WHEN value >= 3 THEN 1 ELSE -1 END',
    );
    await queryRunner.createCheckConstraint(
      'votes',
      new TableCheck({
        name: 'CHK_votes_value',
        expression: '"value" IN (1, -1)',
      }),
    );
  }
}
