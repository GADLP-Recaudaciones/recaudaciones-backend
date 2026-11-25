import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

import { Usuario } from '../../usuario/entities/usuario.entity';
import { Modulo } from '../../modulo/entities/modulo.entity';

/**
 * Módulo: Seguridad / Permiso
 * Archivo: permiso.entity.ts
 *
 * Descripción:
 * Representa la tabla seguridad.permiso.
 * Administra el catálogo de acciones autorizables
 * dentro del sistema.
 *
 * Cada permiso pertenece a un módulo (seguridad.modulo), lo que
 * permite agrupar el catálogo y filtrar los permisos por módulo
 * al asignarlos a un rol.
 */
@Entity({ schema: 'seguridad', name: 'permiso' })
@Unique('UQ_permiso_codigo', ['codigo'])
export class Permiso {
  /** Identificador UUID del permiso. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** UUID del módulo al que pertenece el permiso. */
  @Column({
    name: 'modulo_id',
    type: 'uuid',
    nullable: false,
  })
  modulo_id!: string;

  /** Relación con el módulo propietario del permiso. */
  @ManyToOne(() => Modulo, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'modulo_id',
    referencedColumnName: 'id',
  })
  modulo!: Modulo;

  /** Código funcional único del permiso. */
  @Column({
    name: 'codigo',
    type: 'varchar',
    length: 100,
    nullable: false,
  })
  codigo!: string;

  /** Descripción funcional del permiso. */
  @Column({
    name: 'descripcion',
    type: 'text',
    nullable: false,
  })
  descripcion!: string;

  /** Estado del registro: ACTIVO o INACTIVO. */
  @Column({
    name: 'estado',
    type: 'varchar',
    length: 50,
    default: 'ACTIVO',
    nullable: false,
  })
  estado!: string;

  /** Fecha de creación. */
  @Column({
    name: '_created_at',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt!: Date;

  /** Fecha de última actualización. */
  @Column({
    name: '_updated_at',
    type: 'timestamptz',
    nullable: true,
  })
  updatedAt!: Date | null;

  /** Fecha de eliminación lógica. */
  @Column({
    name: '_deleted_at',
    type: 'timestamptz',
    nullable: true,
  })
  deletedAt!: Date | null;

  // Identificador del usuario que creó el registro.
  @Column({
    type: 'uuid',
    name: '_user_created',
  })
  _user_created!: string;

  /**
   * Relación con el usuario responsable de la creación.
   * No permite eliminar usuarios que tengan registros asociados.
   */
  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: '_user_created',
    referencedColumnName: 'id',
  })
  usuario_creador!: Usuario;

  // Identificador del usuario que realizó la última actualización.
  @Column({
    type: 'uuid',
    name: '_user_update',
    nullable: true,
  })
  _user_update!: string | null;

  /**
   * Relación con el usuario responsable de la actualización.
   */
  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: '_user_update',
    referencedColumnName: 'id',
  })
  usuario_actualizador!: Usuario | null;

  // Identificador del usuario que realizó la eliminación lógica.
  @Column({
    type: 'uuid',
    name: '_user_delete',
    nullable: true,
  })
  _user_delete!: string | null;

  /**
   * Relación con el usuario responsable de la eliminación lógica.
   */
  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: '_user_delete',
    referencedColumnName: 'id',
  })
  usuario_eliminador!: Usuario | null;
}