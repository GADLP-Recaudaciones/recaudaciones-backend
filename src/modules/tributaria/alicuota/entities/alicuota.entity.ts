import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { TipoTramite } from 'src/modules/tramite/tipo-tramite/entities/tipo-tramite.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Módulo: Tributaria - Alícuota
 * Archivo: alicuota.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.alicuota.
 * Representa el porcentaje aplicable según el parentesco y el tipo de trámite.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'alicuota' })
export class Alicuota {
  /** Identificador UUID de la alícuota. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** FK al tipo de trámite del grupo TRIBUTARIO. */
  @Column({ type: 'uuid', name: 'tipo_tramite_id' })
  tipo_tramite_id!: string;

  @ManyToOne(() => TipoTramite, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'tipo_tramite_id', referencedColumnName: 'id' })
  tipo_tramite!: TipoTramite;

  /** Parentesco al que aplica la alícuota. */
  @Column({ type: 'varchar', length: 50 })
  parentesco!: string;

  /** Porcentaje de la alícuota; se almacena directamente (ej. 1.5 = 1.5%). */
  @Column({ type: 'numeric', precision: 6, scale: 4 })
  porcentaje!: string;

  /** Fecha desde la cual es vigente la alícuota. */
  @Column({ type: 'date', name: 'vigente_desde' })
  vigente_desde!: string;

  /** Fecha hasta la cual es vigente la alícuota. */
  @Column({ type: 'date', name: 'vigente_hasta', nullable: true })
  vigente_hasta!: string | null;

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
