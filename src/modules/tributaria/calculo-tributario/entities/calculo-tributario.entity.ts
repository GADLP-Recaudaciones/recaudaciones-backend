import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Transmision } from '../../transmision/entities/transmision.entity';
import { Alicuota } from '../../alicuota/entities/alicuota.entity';
import { SubtipoTramite } from '../../subtipo-tramite/entities/subtipo-tramite.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Módulo: Tributaria - Cálculo Tributario
 * Archivo: calculo-tributario.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.calculo_tributario.
 * Representa el resultado versionado del cálculo de una transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'calculo_tributario' })
export class CalculoTributario {
  /** Identificador UUID del cálculo. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** FK a la transmisión. */
  @Column({ type: 'uuid', name: 'liquidacion_id' })
  transmision_id!: string;

  /** Relación con la transmisión. */
  @ManyToOne(() => Transmision, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'liquidacion_id', referencedColumnName: 'id' })
  transmision!: Transmision;

  /** FK a la alícuota. */
  @Column({ type: 'uuid', name: 'alicuota_id' })
  alicuota_id!: string;

  /** Relación con la alícuota. */
  @ManyToOne(() => Alicuota, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'alicuota_id', referencedColumnName: 'id' })
  alicuota!: Alicuota;

  /** FK al subtipo de trámite. */
  @Column({ type: 'uuid', name: 'subtipo_tramite_id' })
  subtipo_tramite_id!: string;

  /** Relación con el subtipo de trámite. */
  @ManyToOne(() => SubtipoTramite, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'subtipo_tramite_id', referencedColumnName: 'id' })
  subtipo_tramite!: SubtipoTramite;

  /** FK al usuario que realizó el cálculo. */
  @Column({ type: 'uuid', name: 'usuario_id' })
  usuario_id!: string;

  /** Relación con el usuario. */
  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'usuario_id', referencedColumnName: 'id' })
  usuario!: Usuario;

  /** Versión de la fórmula aplicada. */
  @Column({ type: 'varchar', length: 50, name: 'version_formula' })
  version_formula!: string;

  /** Parámetros aplicados en el cálculo (JSON). */
  @Column({ type: 'jsonb', name: 'parametros_aplicados' })
  parametros_aplicados!: Record<string, unknown>;

  /** Base imponible usada en el cálculo. */
  @Column({ type: 'numeric', precision: 14, scale: 2, name: 'base_imponible' })
  base_imponible!: string;

  /** Alícuota aplicada en el cálculo. */
  @Column({
    type: 'numeric',
    precision: 6,
    scale: 4,
    name: 'alicuota_aplicada',
  })
  alicuota_aplicada!: string;

  /** Tributo omitido. */
  @Column({ type: 'numeric', precision: 14, scale: 2, name: 'tributo_omitido' })
  tributo_omitido!: string;

  /** Interés aplicado. */
  @Column({ type: 'numeric', precision: 8, scale: 4, name: 'interes_aplicado' })
  interes_aplicado!: string;

  /** Intereses calculados. */
  @Column({ type: 'numeric', precision: 14, scale: 2 })
  intereses!: string;

  /** Multa aplicada. */
  @Column({ type: 'numeric', precision: 14, scale: 2 })
  multa!: string;

  /** Exención aplicada. */
  @Column({ type: 'numeric', precision: 14, scale: 2 })
  exencion!: string;

  /** Pago a cuenta. */
  @Column({ type: 'numeric', precision: 14, scale: 2, name: 'pago_a_cuenta' })
  pago_a_cuenta!: string;

  /** Deuda tributaria. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    name: 'deuda_tributaria',
  })
  deuda_tributaria!: string;

  /** Total a pagar. */
  @Column({ type: 'numeric', precision: 14, scale: 2, name: 'total_pagar' })
  total_pagar!: string;

  /** Días de mora. */
  @Column({ type: 'integer', name: 'dias_mora' })
  dias_mora!: number;

  /** Fecha límite de pago. */
  @Column({ type: 'date', name: 'fecha_limite_pago' })
  fecha_limite_pago!: string;

  /** Fecha y hora del cálculo. */
  @Column({
    type: 'timestamptz',
    name: 'fecha_calculo',
    default: () => 'clock_timestamp()',
  })
  fecha_calculo!: Date;

  /** Indica si el cálculo es el vigente. */
  @Column({ type: 'boolean', default: true })
  vigente!: boolean;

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
