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

  // 1 against, 3 neutral, 5 in favour
  @Column('smallint')
  value!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
