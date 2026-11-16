import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Transmision } from '../../transmision/entities/transmision.entity';
import { RequisitoTributario } from '../../requisito-tributario/entities/requisito-tributario.entity';
import { SubtipoTramite } from '../../subtipo-tramite/entities/subtipo-tramite.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Módulo: Tributaria - Requisito de Transmisión
 * Archivo: requisito-transmision.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.requisito_transmision.
 * Registra la entrega y verificación de un requisito en una transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'requisito_transmision' })
export class RequisitoTransmision {
  /** Identificador UUID del requisito de transmisión. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** FK a la transmisión. */
  @Column({ type: 'uuid', name: 'transmision_id' })
  transmision_id!: string;

  /** Relación con la transmisión. */
  @ManyToOne(() => Transmision, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'transmision_id', referencedColumnName: 'id' })
  transmision!: Transmision;

  /** FK al requisito tributario. */
  @Column({ type: 'uuid', name: 'requisito_trib_id' })
  requisito_trib_id!: string;

  /** Relación con el requisito tributario. */
  @ManyToOne(() => RequisitoTributario, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'requisito_trib_id', referencedColumnName: 'id' })
  requisito_tributario!: RequisitoTributario;

  /** FK al subtipo de trámite. */
  @Column({ type: 'uuid', name: 'subtipo_tramite_id' })
  subtipo_tramite_id!: string;

  /** Relación con el subtipo de trámite. */
  @ManyToOne(() => SubtipoTramite, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'subtipo_tramite_id', referencedColumnName: 'id' })
  subtipo_tramite!: SubtipoTramite;

  /** Indica si el requisito fue entregado. */
  @Column({ type: 'boolean', default: false })
  entregado!: boolean;

  /** Observaciones sobre la entrega. */
  @Column({ type: 'text', nullable: true })
  observaciones!: string | null;

  /** UUID del usuario que verificó el requisito. */
  @Column({ type: 'uuid', name: 'verificado_por', nullable: true })
  verificado_por!: string | null;

  /** Relación con el usuario verificador. */
  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'verificado_por', referencedColumnName: 'id' })
  verificador!: Usuario | null;

  /** Fecha de verificación. */
  @Column({ type: 'timestamptz', name: 'fecha_verificacion', nullable: true })
  fecha_verificacion!: Date | null;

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