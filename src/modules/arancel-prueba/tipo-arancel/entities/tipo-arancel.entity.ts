/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: tipo-arancel.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad TipoArancel,
 * correspondiente a la tabla tipo_arancel del esquema catalogo.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';

/**
 * Entidad TipoArancel.
 * Representa la clasificación de los aranceles registrados
 * en el sistema, permitiendo organizarlos mediante códigos,
 * nombres, tipos y grupos.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@Entity({ schema: 'arancel_prueba', name: 'tipo_arancel' })
export class TipoArancel {
  /*
   * Identificador único del tipo de arancel.
   * Generado y administrado desde el backend.
   */
  @PrimaryColumn('uuid')
  id!: string;

  /*
   * Código único de identificación del tipo de arancel.
   */
  @Column({
    type: 'varchar',
    name: 'codigo',
    length: 30,
  })
  codigo!: string;

  /*
   * Nombre o descripción del tipo de arancel.
   */
  @Column({
    type: 'varchar',
    name: 'nombre',
    length: 150,
  })
  nombre!: string;

  /*
   * Clasificación o modalidad del arancel.
   */
  @Column({
    type: 'varchar',
    name: 'tipo',
    length: 50,
  })
  tipo!: string;

  /*
   * Grupo al que pertenece el tipo de arancel.
   */
  @Column({
    type: 'varchar',
    name: 'grupo',
    length: 100,
  })
  grupo!: string;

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
   * Administrada desde el backend.
   */
  @Column({
    type: 'timestamptz',
    name: '_created_at',
  })
  createdAt!: Date;

  /*
   * Fecha y hora de última actualización.
   * Administrada desde el backend.
   */
  @Column({
    type: 'timestamptz',
    name: '_updated_at',
    nullable: true,
  })
  updatedAt!: Date | null;

  /*
   * Fecha y hora de eliminación lógica.
   */
  @Column({
    type: 'timestamptz',
    name: '_deleted_at',
    nullable: true,
  })
  deletedAt!: Date | null;

  /*
   * Identificador del usuario creador.
   */
  @Column({
    type: 'uuid',
    name: 'usuario_creador_id',
  })
  usuario_creador_id!: string;

  /*
   * Relación con el usuario creador.
   */
  @ManyToOne(() => Usuario, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'usuario_creador_id',
    referencedColumnName: 'id',
  })
  usuario_creador!: Usuario;

  /*
   * Identificador del usuario actualizador.
   */
  @Column({
    type: 'uuid',
    name: 'usuario_actualizador_id',
    nullable: true,
  })
  usuario_actualizador_id!: string | null;

  /*
   * Relación con el usuario actualizador.
   */
  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'usuario_actualizador_id',
    referencedColumnName: 'id',
  })
  usuario_actualizador!: Usuario | null;

  /*
   * Identificador del usuario que realizó la baja lógica.
   */
  @Column({
    type: 'uuid',
    name: 'usuario_eliminador_id',
    nullable: true,
  })
  usuario_eliminador_id!: string | null;

  /*
   * Relación con el usuario que realizó la baja lógica.
   */
  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'usuario_eliminador_id',
    referencedColumnName: 'id',
  })
  usuario_eliminador!: Usuario | null;
}
