import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('user_preferences')
export class UserPreference {
  @PrimaryColumn('uuid')
  user_id!: string;

  @Column('text', { array: true, default: () => "'{}'" })
  food!: string[];

  @Column('text', { array: true, default: () => "'{}'" })
  activities!: string[];

  @UpdateDateColumn()
  updatedAt!: Date;
}
