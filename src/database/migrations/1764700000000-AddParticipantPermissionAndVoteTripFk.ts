import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableForeignKey,
  TableUnique,
} from 'typeorm';

export class AddParticipantPermissionAndVoteTripFk1764700000000 implements MigrationInterface {
  name = 'AddParticipantPermissionAndVoteTripFk1764700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'trip_participants',
      new TableColumn({
        name: 'can_edit_itinerary',
        type: 'boolean',
        default: false,
      }),
    );

    // vote and proposal in the same trip
    await queryRunner.createUniqueConstraint(
      'proposals',
      new TableUnique({
        name: 'UQ_proposals_trip_id',
        columnNames: ['trip_id', 'id'],
      }),
    );
    await queryRunner.createForeignKey(
      'votes',
      new TableForeignKey({
        name: 'FK_votes_proposal_trip',
        columnNames: ['trip_id', 'proposal_id'],
        referencedTableName: 'proposals',
        referencedColumnNames: ['trip_id', 'id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropForeignKey('votes', 'FK_votes_proposal_trip');
    await queryRunner.dropUniqueConstraint('proposals', 'UQ_proposals_trip_id');
    await queryRunner.dropColumn('trip_participants', 'can_edit_itinerary');
  }
}
