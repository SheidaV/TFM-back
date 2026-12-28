import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class DropUserBirthDate1765200000000 implements MigrationInterface {
  name = 'DropUserBirthDate1765200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('users', 'birth_date');
  }

  // the deleted dates cannot be recovered
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'users',
      new TableColumn({ name: 'birth_date', type: 'date', isNullable: true }),
    );
  }
}
