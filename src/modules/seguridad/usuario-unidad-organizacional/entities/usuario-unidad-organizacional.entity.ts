import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { Usuario } from '../../usuario/entities/usuario.entity';
import { UnidadOrganizacional } from '../../unidad-organizacional/entities/unidad-organizacional.entity';

/**
 * Módulo: Seguridad / UsuarioUnidadOrganizacional
 * Archivo: usuario-unidad-organizacional.entity.ts
 *
 * Descripción:
 * Representa la tabla seguridad.usuario_unidad_organizacional.
 * Guarda las unidades organizacionales ADICIONALES asignadas a un usuario.
 *
 * La unidad principal sigue viviendo en usuario.unidad_organizacional_id
 * y no se gestiona desde esta entidad.
 */
@Entity({ schema: 'seguridad', name: 'usuario_unidad_organizacional' })
@Unique('UQ_usuario_unidad_organizacional', [
  'usuario_id',
  'unidad_organizacional_id',
])
export class UsuarioUnidadOrganizacional {
  /** Identificador UUID de la asignación. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** UUID del usuario asignado. */
  @Column({ name: 'usuario_id', type: 'uuid', nullable: false })
  usuario_id!: string;

  /** Relación con el usuario asignado. */
  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'usuario_id', referencedColumnName: 'id' })
  usuario!: Usuario;

  /** UUID de la unidad organizacional adicional. */
  @Column({
    name: 'unidad_organizacional_id',
    type: 'uuid',
    nullable: false,
  })
  unidad_organizacional_id!: string;

  /** Relación con la unidad organizacional adicional. */
  @ManyToOne(() => UnidadOrganizacional, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'unidad_organizacional_id',
    referencedColumnName: 'id',
  })
  unidad_organizacional!: UnidadOrganizacional;

  /** Estado de la asignación. */
  @Column({
    name: 'estado',
    type: 'varchar',
    length: 10,
    default: 'ACTIVO',
    nullable: false,
  })
  estado!: string;

  /** Fecha de creación. */
  @CreateDateColumn({ name: '_created_at', type: 'timestamptz' })
  createdAt!: Date;

  /** Fecha de actualización. */
  @UpdateDateColumn({ name: '_updated_at', type: 'timestamptz', nullable: true })
  updatedAt!: Date | null;

  /** Fecha de eliminación lógica. */
  @Column({ name: '_deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;

  /** UUID del usuario que creó la asignación. */
  @Column({ name: '_user_created', type: 'uuid', nullable: true })
  _user_created!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_created', referencedColumnName: 'id' })
  usuario_creador!: Usuario | null;

  /** UUID del usuario que actualizó la asignación. */
  @Column({ name: '_user_update', type: 'uuid', nullable: true })
  _user_update!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_update', referencedColumnName: 'id' })
  usuario_actualizador!: Usuario | null;

  /** UUID del usuario que realizó la baja lógica. */
  @Column({ name: '_user_delete', type: 'uuid', nullable: true })
  _user_delete!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_delete', referencedColumnName: 'id' })
  usuario_eliminador!: Usuario | null;
}