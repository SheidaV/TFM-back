import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddUserBlocked1765000000000 implements MigrationInterface {
  name = 'AddUserBlocked1765000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'users',
      new TableColumn({ name: 'is_blocked', type: 'boolean', default: false }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('users', 'is_blocked');
  }
}
