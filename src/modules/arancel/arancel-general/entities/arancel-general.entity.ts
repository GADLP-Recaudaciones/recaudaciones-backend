/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-general.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad ArancelGeneral,
 * correspondiente a la tabla arancel_general del esquema catalogo.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
  OneToMany,
  Unique,
} from 'typeorm';
import { ArancelDetalle } from '../../arancel-detalle/entities/arancel-detalle.entity';
import { UnidadEjecutora } from '../../unidad-ejecutora/entities/unidad-ejecutora.entity';

/**
 * Entidad ArancelGeneral.
 * Representa la información general de un arancel,
 * incluyendo su nombre, descripción y estado.
 *
 * Un arancel general puede contener múltiples detalles
 * asociados a diferentes unidades ejecutoras.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@Entity({ schema: 'arancel', name: 'arancel_general' })
@Unique('UQ_arancel_general_codigo', ['codigo'])
export class ArancelGeneral {
  /*
   * Identificador único del arancel general.
   * Generado y administrado desde el backend.
   */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /*
   * Identificador de la unidad ejecutora relacionada.
   */
  @Column({
    type: 'uuid',
    name: 'organizacion_id',
  })
  unidad_ejecutora_id!: string;

  /*
   * Relación con la unidad ejecutora.
   */
  @ManyToOne(() => UnidadEjecutora, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'organizacion_id',
    referencedColumnName: 'id',
  })
  unidad_ejecutora!: UnidadEjecutora;

  /*
   * Nombre del arancel general.
   */
  @Column({
    type: 'varchar',
    name: 'nombre',
    length: 150,
  })
  nombre!: string;

  /*
   * codigo del arancel general.
   */
  @Column({
    type: 'varchar',
    name: 'codigo',
    length: 150,
  })
  codigo!: string;

  /*
   * Descripción general del arancel.
   */
  @Column({
    type: 'text',
    name: 'descripcion',
    nullable: true,
  })
  descripcion!: string | null;

  /*
   * Estado del registro: ACTIVO / INACTIVO.
   */
  @Column({
    type: 'varchar',
    name: 'estado',
    length: 10,
  })
  estado!: string;

  /*
   * Fecha y hora de creación.
   */
  @Column({
    type: 'timestamp',
    name: '_created_at',
  })
  _created_at!: Date;

  /*
   * Fecha y hora de última actualización.
   */
  @Column({
    type: 'timestamp',
    name: '_updated_at',
    nullable: true,
  })
  _updated_at!: Date | null;

  /*
   * Fecha y hora de eliminación lógica.
   */
  @Column({
    type: 'timestamptz',
    name: '_deleted_at',
    nullable: true,
  })
  _deleted_at!: Date | null;

  /*
   * id del usuario creador.
   */
  @Column({
    type: 'varchar',
    name: '_user_created',
  })
  _user_created!: string;

  /*
   * Relación con el usuario creador.
   */
  @ManyToOne(() => Usuario, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_created',
    referencedColumnName: 'id',
  })
  _user_created_relacion!: Usuario;

  /*
   * id del usuario actualizador.
   */
  @Column({
    type: 'varchar',
    name: '_user_update',
    nullable: true,
  })
  _user_update!: string | null;

  /*
   * Relación con el usuario actualizador.
   */
  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_update',
    referencedColumnName: 'id',
  })
  _user_update_relacion!: Usuario | null;

  /*
   * id del usuario que realizó la baja lógica.
   */
  @Column({
    type: 'varchar',
    name: '_user_delete',
    nullable: true,
  })
  _user_delete!: string | null;

  /*
   * Relación con el usuario que realizó la baja lógica.
   */
  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_delete',
    referencedColumnName: 'id',
  })
  _user_delete_relacion!: Usuario | null;

  @OneToMany(() => ArancelDetalle, (detalle) => detalle.arancel_general)
  detalles!: ArancelDetalle[];
}
