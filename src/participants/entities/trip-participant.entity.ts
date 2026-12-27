import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { Trip } from '../../trips/entities/trip.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { Role } from './role.entity.js';

@Entity('trip_participants')
export class TripParticipant {
  @PrimaryColumn('uuid')
  trip_id!: string;

  @PrimaryColumn('uuid')
  user_id!: string;

  @ManyToOne(() => Trip, (trip) => trip.participants, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'trip_id' })
  trip!: Relation<Trip>;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Role)
  @JoinColumn({ name: 'role_id' })
  role!: Role;

  // pending until the invited person accepts
  @Column({ type: 'varchar', length: 20, default: 'accepted' })
  status!: 'pending' | 'accepted';

  // granted by the owner, who can always edit
  @Column({ default: false })
  can_edit_itinerary!: boolean;

  @CreateDateColumn()
  createdAt!: Date;
}
