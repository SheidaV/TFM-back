import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddProposalActivityTags1764600000000 implements MigrationInterface {
  name = 'AddProposalActivityTags1764600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'proposals',
      new TableColumn({
        name: 'activity_tags',
        type: 'text',
        isArray: true,
        default: "'{}'",
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('proposals', 'activity_tags');
  }
}
