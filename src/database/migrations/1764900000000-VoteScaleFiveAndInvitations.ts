import {
  MigrationInterface,
  QueryRunner,
  TableCheck,
  TableColumn,
} from 'typeorm';

export class VoteScaleFiveAndInvitations1764900000000 implements MigrationInterface {
  name = 'VoteScaleFiveAndInvitations1764900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // votes: any value from 1 to 5
    await queryRunner.dropCheckConstraint('votes', 'CHK_votes_value');
    await queryRunner.createCheckConstraint(
      'votes',
      new TableCheck({
        name: 'CHK_votes_value',
        expression: '"value" BETWEEN 1 AND 5',
      }),
    );

    // invitations: pending until the invited person accepts
    await queryRunner.addColumn(
      'trip_participants',
      new TableColumn({
        name: 'status',
        type: 'varchar',
        length: '20',
        default: "'accepted'",
      }),
    );
    await queryRunner.createCheckConstraint(
      'trip_participants',
      new TableCheck({
        name: 'CHK_trip_participants_status',
        expression: "\"status\" IN ('pending', 'accepted')",
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropCheckConstraint(
      'trip_participants',
      'CHK_trip_participants_status',
    );
    await queryRunner.query(
      "DELETE FROM trip_participants WHERE status = 'pending'",
    );
    await queryRunner.dropColumn('trip_participants', 'status');
    await queryRunner.dropCheckConstraint('votes', 'CHK_votes_value');
    await queryRunner.query(
      'UPDATE votes SET value = CASE WHEN value >= 4 THEN 5 WHEN value <= 2 THEN 1 ELSE 3 END',
    );
    await queryRunner.createCheckConstraint(
      'votes',
      new TableCheck({
        name: 'CHK_votes_value',
        expression: '"value" IN (1, 3, 5)',
      }),
    );
  }
}
