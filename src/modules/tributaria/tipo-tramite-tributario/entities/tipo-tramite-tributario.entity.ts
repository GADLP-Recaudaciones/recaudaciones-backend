import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

/**
 * Módulo: Tributaria - Tipo de Trámite Tributario
 * Archivo: tipo-tramite-tributario.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.tipo_tramite_tributario.
 * Es la entidad raíz del módulo (no tiene FKs salientes).
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'tipo_tramite_tributario' })
@Unique('UQ_tipo_tramite_tributario_codigo', ['codigo'])
export class TipoTramiteTributario {
  /** Identificador UUID del tipo de trámite. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** Código estable del tipo de trámite. */
  @Column({ type: 'varchar', length: 30 })
  codigo!: string;

  /** Nombre descriptivo del tipo de trámite. */
  @Column({ type: 'varchar', length: 150 })
  nombre!: string;

  /** Grupo al que pertenece el tipo de trámite. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  grupo!: string | null;

  /** Campo heredado opcional de ocurrencia. */
  @Column({ type: 'smallint', nullable: true })
  ocurrencia!: number | null;

  /** Descripción opcional del tipo de trámite. */
  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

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
