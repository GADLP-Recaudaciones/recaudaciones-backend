import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { ProvinciaMunicipio } from './provincia.entity';

export interface CoordenadasMunicipio {
  lat: number | string;
  lng: number | string;
}

@Entity({ schema: 'catalogo', name: 'municipio' })
@Unique('UQ_municipio_codigo_municipio', ['codigo_municipio'])
export class Municipio {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 6 })
  codigo_municipio!: string;

  @Column({ type: 'uuid' })
  provincia_id!: string;

  @ManyToOne(() => ProvinciaMunicipio, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'provincia_id', referencedColumnName: 'id' })
  provincia!: ProvinciaMunicipio;

  @Column({ type: 'varchar', length: 150 })
  nombre!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  estado!: string;

  @Column({ type: 'jsonb', nullable: true })
  coordenadas!: CoordenadasMunicipio | null;

  @Column({ name: '_created_at', type: 'timestamptz', nullable: true })
  createdAt!: Date | null;

  @Column({ name: '_updated_at', type: 'timestamptz', nullable: true })
  updatedAt!: Date | null;

  @Column({ name: '_deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;

  @Column({ name: '_user_created', type: 'uuid', nullable: true })
  _user_created!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_created', referencedColumnName: 'id' })
  usuario_creador!: Usuario | null;

  @Column({ name: '_user_update', type: 'uuid', nullable: true })
  _user_update!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_update', referencedColumnName: 'id' })
  usuario_actualizador!: Usuario | null;

  @Column({ name: '_user_delete', type: 'uuid', nullable: true })
  _user_delete!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_delete', referencedColumnName: 'id' })
  usuario_eliminador!: Usuario | null;
}
