import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { TipoTramiteTributario } from '../../tipo-tramite-tributario/entities/tipo-tramite-tributario.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

/**
 * Módulo: Tributaria - Subtipo de Trámite
 * Archivo: subtipo-tramite.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.subtipo_tramite.
 * Depende de tipo_tramite_tributario.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'subtipo_tramite' })
@Unique('UQ_subtipo_tramite_tipo_codigo', ['tipo_tramite_id', 'codigo'])
export class SubtipoTramite {
  /** Identificador UUID del subtipo de trámite. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** FK al tipo de trámite tributario. */
  @Column({ type: 'uuid', name: 'tipo_tramite_id' })
  tipo_tramite_id!: string;

  /** Relación con el tipo de trámite tributario. */
  @ManyToOne(() => TipoTramiteTributario, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'tipo_tramite_id', referencedColumnName: 'id' })
  tipo_tramite!: TipoTramiteTributario;

  /** Código estable del subtipo de trámite. */
  @Column({ type: 'varchar', length: 50 })
  codigo!: string;

  /** Nombre descriptivo del subtipo de trámite. */
  @Column({ type: 'varchar', length: 150 })
  nombre!: string;

  /** Estado del registro: ACTIVO o INACTIVO. */
  @Column({ type: 'varchar', default: 'ACTIVO' })
  estado!: string;

  /** Fecha y hora de creación del registro. */
  @Column({
    type: 'timestamptz',
    name: '_created_at',
    default: () => 'clock_timestamp()',
  })
  createdAt!: Date;

  /** Fecha y hora de la última actualización. */
  @Column({
    type: 'timestamptz',
    name: '_updated_at',
    default: () => 'clock_timestamp()',
  })
  updatedAt!: Date;

  /** Fecha y hora de eliminación lógica. */
  @Column({
    type: 'timestamptz',
    name: '_deleted_at',
    nullable: true,
  })
  deletedAt!: Date | null;

  /** UUID del usuario que creó el registro. */
  @Column({ type: 'uuid', name: '_user_created' })
  _user_created!: string;

  /** Relación con el usuario creador. */
  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_created', referencedColumnName: 'id' })
  usuario_creador!: Usuario;

  /** UUID del usuario que actualizó el registro. */
  @Column({ type: 'uuid', name: '_user_update', nullable: true })
  _user_update!: string | null;

  /** Relación con el usuario actualizador. */
  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_update', referencedColumnName: 'id' })
  usuario_actualizador!: Usuario | null;

  /** UUID del usuario que inactivó el registro. */
  @Column({ type: 'uuid', name: '_user_delete', nullable: true })
  _user_delete!: string | null;

  /** Relación con el usuario eliminador. */
  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_delete', referencedColumnName: 'id' })
  usuario_eliminador!: Usuario | null;
}
