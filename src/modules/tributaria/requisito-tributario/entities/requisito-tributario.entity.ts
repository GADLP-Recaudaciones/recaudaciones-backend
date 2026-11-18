import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { SubtipoTramite } from '../../subtipo-tramite/entities/subtipo-tramite.entity';
import { Requisito } from 'src/modules/catalogo/requisito/entities/requisito.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

/**
 * Módulo: Tributaria - Requisito Tributario
 * Archivo: requisito-tributario.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.requisito_tributario.
 * Asigna un requisito del catálogo a un subtipo de trámite.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'requisito_tributario' })
@Unique('UQ_requisito_tributario_subtipo_requisito', [
  'subtipo_tramite_id',
  'requisito_id',
])
export class RequisitoTributario {
  /** Identificador UUID del requisito tributario. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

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

  /** FK al requisito del catálogo. */
  @Column({ type: 'uuid', name: 'requisito_id' })
  requisito_id!: string;

  /** Relación con el requisito del catálogo. */
  @ManyToOne(() => Requisito, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'requisito_id', referencedColumnName: 'id' })
  requisito!: Requisito;

  /** Indica si el requisito es obligatorio. */
  @Column({ type: 'boolean', default: true })
  obligatorio!: boolean;

  /** Orden de presentación del requisito. */
  @Column({ type: 'smallint', default: 0 })
  orden!: number;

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
