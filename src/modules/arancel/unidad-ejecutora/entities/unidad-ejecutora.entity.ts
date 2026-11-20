/**
 * Módulo: Catálogo - Gestión de Unidades Ejecutoras
 * Archivo: unidad-ejecutora.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad UnidadEjecutora,
 * correspondiente a la tabla unidad_ejecutora del esquema catalogo.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { TipoArancel } from '../../tipo-arancel/entities/tipo-arancel.entity';
import { UnidadOrganizacional } from 'src/modules/seguridad/unidad-organizacional/entities/unidad-organizacional.entity';

/**
 * Entidad UnidadEjecutora.
 * Representa una unidad ejecutora asociada a un tipo de arancel,
 * permitiendo identificarla mediante un nombre y código.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@Entity({ schema: 'arancel', name: 'unidad_ejecutora' })
export class UnidadEjecutora {
  /*
   * Identificador único de la unidad ejecutora.
   * Generado y administrado desde el backend.
   */
  @PrimaryColumn('uuid')
  id!: string;

  /*
   * Identificador del tipo de arancel relacionado.
   */
  @Column({
    type: 'uuid',
    name: 'tipo_arancel_id',
  })
  tipo_arancel_id!: string;

  @Column({
    type: 'uuid',
    name: 'unidad_organizacional_id',
  })
  unidad_organizacional_id!: string;
  /*
   * Relación con el tipo de arancel.
   */
  @ManyToOne(() => TipoArancel, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'tipo_arancel_id',
    referencedColumnName: 'id',
  })
  tipo_arancel!: TipoArancel;

  @ManyToOne(() => UnidadOrganizacional, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'unidad_organizacional_id',
    referencedColumnName: 'id',
  })
  unidad_organizacional!: UnidadOrganizacional;

  /*
   * Nombre de la unidad ejecutora.
   */
  @Column({
    type: 'varchar',
    name: 'nombre',
    length: 150,
  })
  nombre!: string;

  /*
   * Código de identificación de la unidad ejecutora.
   */
  @Column({
    type: 'varchar',
    name: 'codigo',
    length: 30,
  })
  codigo!: string;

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
}
