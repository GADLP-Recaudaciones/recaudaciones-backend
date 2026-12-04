/**
 * Módulo: Catálogo - Sucursal
 * Archivo: sucursal.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad Sucursal,
 * correspondiente a la tabla sucursal del esquema catalogo.
 *
 * Una sucursal representa una sede operativa de la institución
 * (por ejemplo: Central - La Paz, El Alto).
 */

import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity({ schema: 'catalogo', name: 'sucursal' })
@Unique('UQ_sucursal_nombre', ['nombre'])
export class Sucursal {
  /** Identificador único de la sucursal. */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /**
   * Nombre de la sucursal.
   * Ejemplo: CENTRAL - LA PAZ, EL ALTO.
   */
  @Column({ type: 'varchar', length: 100 })
  nombre!: string;

  /** Descripción opcional de la sucursal. */
  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  /** Dirección física de la sucursal. */
  @Column({ type: 'varchar', length: 250, nullable: true })
  direccion!: string | null;

  /** Estado actual del registro: ACTIVO o INACTIVO. */
  @Column({
    type: 'varchar',
    length: 10,
    default: 'ACTIVO',
  })
  estado!: string;

  /** Fecha y hora de creación del registro. */
  @Column({
    type: 'timestamptz',
    name: '_created_at',
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt!: Date;

  /** Fecha y hora de la última actualización del registro. */
  @Column({
    type: 'timestamptz',
    name: '_updated_at',
    nullable: true,
  })
  updatedAt!: Date | null;

  /** Fecha y hora de inactivación lógica del registro. */
  @Column({
    type: 'timestamptz',
    name: '_deleted_at',
    nullable: true,
  })
  deletedAt!: Date | null;

  /** UUID del usuario que creó el registro. */
  @Column({
    type: 'uuid',
    name: '_user_created',
  })
  _user_created!: string;

  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: '_user_created',
    referencedColumnName: 'id',
  })
  _user_created_relacion!: Usuario;

  /** UUID del usuario que actualizó el registro. */
  @Column({
    type: 'uuid',
    name: '_user_update',
    nullable: true,
  })
  _user_update!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: '_user_update',
    referencedColumnName: 'id',
  })
  _user_update_relacion!: Usuario | null;

  /** UUID del usuario que inactivó el registro. */
  @Column({
    type: 'uuid',
    name: '_user_delete',
    nullable: true,
  })
  _user_delete!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: '_user_delete',
    referencedColumnName: 'id',
  })
  _user_delete_relacion!: Usuario | null;
}