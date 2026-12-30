import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateUserPreferencesTable1765400000000 implements MigrationInterface {
  name = 'CreateUserPreferencesTable1765400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user_preferences',
        columns: [
          { name: 'user_id', type: 'uuid', isPrimary: true },
          { name: 'food', type: 'text', isArray: true, default: "'{}'" },
          { name: 'activities', type: 'text', isArray: true, default: "'{}'" },
          { name: 'updatedAt', type: 'timestamp', default: 'now()' },
        ],
        foreignKeys: [
          {
            columnNames: ['user_id'],
            referencedTableName: 'users',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('user_preferences');
  }
}
