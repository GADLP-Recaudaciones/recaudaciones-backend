import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';

@Entity({ schema: 'tramite', name: 'tramite_adjuntos' })
@Index('idx_tramite_adjuntos_tramite', ['tramite_id'])
export class TramiteAdjunto {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'uuid',
    name: 'id_tramite',
  })
  tramite_id!: string;

  @ManyToOne(() => Tramite, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'id_tramite',
    referencedColumnName: 'id',
  })
  tramite!: Tramite;

  @Column({
    type: 'varchar',
    length: 255,
    name: 'nombre_origen',
  })
  nombre_origen!: string;

  @Column({
    type: 'varchar',
    length: 255,
    name: 'nombre_archivo',
  })
  nombre_archivo!: string;

  @Column({
    type: 'varchar',
    length: 500,
    name: 'ruta_archivo',
  })
  ruta_archivo!: string;

  @Column({
    type: 'varchar',
    length: 150,
    name: 'mime_type',
  })
  mime_type!: string;

  @Column({
    type: 'varchar',
    length: 15,
    name: 'extension',
  })
  extension!: string;

  @Column({
    type: 'bigint',
    name: 'tamanio',
  })
  tamanio!: string;

  @Column({
    type: 'varchar',
    length: 250,
    name: 'descripcion',
    nullable: true,
  })
  descripcion!: string | null;

  @Column({
    type: 'varchar',
    name: 'estado',
    default: 'ACTIVO',
  })
  estado!: string;

  @Column({
    type: 'timestamptz',
    name: '_created_at',
    default: () => 'clock_timestamp()',
  })
  createdAt!: Date;

  @Column({
    type: 'timestamptz',
    name: '_updated_at',
    default: () => 'clock_timestamp()',
    nullable: true,
  })
  updatedAt!: Date | null;

  @Column({
    type: 'timestamptz',
    name: '_deleted_at',
    nullable: true,
  })
  deletedAt!: Date | null;

  @Column({
    type: 'uuid',
    name: '_user_created',
  })
  usuario_creador_id!: string;

  @ManyToOne(() => Usuario, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_created',
    referencedColumnName: 'id',
  })
  usuario_creador!: Usuario;

  @Column({
    type: 'uuid',
    name: '_user_update',
    nullable: true,
  })
  usuario_actualizador_id!: string | null;

  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_update',
    referencedColumnName: 'id',
  })
  usuario_actualizador!: Usuario | null;

  @Column({
    type: 'uuid',
    name: '_user_delete',
    nullable: true,
  })
  usuario_eliminador_id!: string | null;

  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_delete',
    referencedColumnName: 'id',
  })
  usuario_eliminador!: Usuario | null;
}
