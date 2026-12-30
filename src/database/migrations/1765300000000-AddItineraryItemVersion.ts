import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddItineraryItemVersion1765300000000 implements MigrationInterface {
  name = 'AddItineraryItemVersion1765300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'itinerary_items',
      new TableColumn({ name: 'version', type: 'int', default: 1 }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('itinerary_items', 'version');
  }
}
