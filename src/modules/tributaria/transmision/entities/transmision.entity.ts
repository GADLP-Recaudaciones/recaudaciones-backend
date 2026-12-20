import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { SubtipoTramite } from '../../subtipo-tramite/entities/subtipo-tramite.entity';
import { Inmueble } from '../../inmueble/entities/inmueble.entity';
import { Mueble } from '../../mueble/entities/mueble.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';

/**
 * Módulo: Tributaria - Transmisión
 * Archivo: transmision.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.transmision.
 * Es el corazón del módulo: une trámite, subtipo y bien (inmueble o mueble).
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'liquidacion' })
export class Transmision {
  /** Identificador UUID de la transmisión. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** FK al trámite. */
  @Column({ type: 'uuid', name: 'tramite_id' })
  tramite_id!: string;

  /** Relación con el trámite. */
  @ManyToOne(() => Tramite, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'tramite_id', referencedColumnName: 'id' })
  tramite!: Tramite;

  /** FK al subtipo de trámite. */
  @Column({ type: 'uuid', name: 'subtipo_tramite_id' })
  subtipo_tramite_id!: string;

  /** Relación con el subtipo de trámite. */
  @ManyToOne(() => SubtipoTramite, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'subtipo_tramite_id', referencedColumnName: 'id' })
  subtipo_tramite!: SubtipoTramite;

  /** FK al inmueble (opcional). */
  @Column({ type: 'uuid', name: 'inmueble_id', nullable: true })
  inmueble_id!: string | null;

  @Column({
    type: 'varchar',
    length: 30,
    name: 'nro_liquidacion',
    nullable: true,
  })
  nro_liquidacion!: string | null;

  @Column({
    type: 'uuid',
    name: 'pago_id',
    nullable: true,
  })
  pago_id!: string | null;
  @ManyToOne(() => Pago, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'pago_id', referencedColumnName: 'id' })
  pago!: Pago | null;

  /** Relación con el inmueble. */
  @ManyToOne(() => Inmueble, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'inmueble_id', referencedColumnName: 'id' })
  inmueble!: Inmueble | null;

  /** FK al mueble (opcional). */
  @Column({ type: 'uuid', name: 'mueble_id', nullable: true })
  mueble_id!: string | null;

  /** Relación con el mueble. */
  @ManyToOne(() => Mueble, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'mueble_id', referencedColumnName: 'id' })
  mueble!: Mueble | null;

  /** Fecha del hecho generador; se completa en el paso Bien y servicios. */
  @Column({ type: 'date', name: 'fecha_hecho_generador', nullable: true })
  fecha_hecho_generador!: string | null;

  /** Fecha de liquidación. */
  @Column({ type: 'date', name: 'fecha_liquidacion', nullable: true })
  fecha_liquidacion!: string | null;

  /** Superficie de transmisión. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    name: 'superficie_trans',
    nullable: true,
  })
  superficie_trans!: string | null;

  /** Base imponible documental. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    name: 'base_imponible_documental',
    nullable: true,
  })
  base_imponible_doc!: string | null;

  /** Base imponible declarada. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    name: 'base_imponible_declarada',
    nullable: true,
  })
  base_imponible_dec!: string | null;

  /** UFV actual. */
  @Column({
    type: 'numeric',
    precision: 12,
    scale: 6,
    name: 'ufv_actual',
    nullable: true,
  })
  ufv_actual!: string | null;

  /** UFV del hecho generador. */
  @Column({
    type: 'numeric',
    precision: 12,
    scale: 6,
    name: 'ufv_hecho_generador',
    nullable: true,
  })
  ufv_hecho_generador!: string | null;

  /** Estado funcional de la transmisión. */
  @Column({ type: 'varchar', length: 30, name: 'estado_transmision' })
  estado_transmision!: string;

  /** Observaciones adicionales. */
  @Column({ type: 'text', nullable: true })
  observaciones!: string | null;

  @Column({
    type: 'varchar',
    length: 500,
    name: 'archivo_pdf',
    nullable: true,
  })
  archivo_pdf!: string | null;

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
