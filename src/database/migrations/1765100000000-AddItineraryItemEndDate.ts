import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddItineraryItemEndDate1765100000000 implements MigrationInterface {
  name = 'AddItineraryItemEndDate1765100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'itinerary_items',
      new TableColumn({ name: 'end_date', type: 'date', isNullable: true }),
    );
    await queryRunner.query(
      'ALTER TABLE itinerary_items DROP CONSTRAINT "CHK_itinerary_items_times"',
    );
    await queryRunner.query(
      'ALTER TABLE itinerary_items ADD CONSTRAINT "CHK_itinerary_items_times" CHECK (end_date IS NOT NULL OR end_time > start_time)',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DELETE FROM itinerary_items WHERE end_time <= start_time',
    );
    await queryRunner.query(
      'ALTER TABLE itinerary_items DROP CONSTRAINT "CHK_itinerary_items_times"',
    );
    await queryRunner.query(
      'ALTER TABLE itinerary_items ADD CONSTRAINT "CHK_itinerary_items_times" CHECK (end_time > start_time)',
    );
    await queryRunner.dropColumn('itinerary_items', 'end_date');
  }
}
