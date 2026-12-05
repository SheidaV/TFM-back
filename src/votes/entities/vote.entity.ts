import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

// trip_id lets the db delete the votes of someone who leaves the trip
@Entity('votes')
export class Vote {
  @PrimaryColumn('uuid')
  proposal_id!: string;

  @PrimaryColumn('uuid')
  user_id!: string;

  @Column('uuid')
  trip_id!: string;

  // from 1 to 5, 3 is neutral
  @Column('smallint')
  value!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
