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

import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';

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

@Entity({ schema: 'arancel_prueba', name: 'arancel_general' })
export class ArancelGeneral {
  /*
   * Identificador único del arancel general.
   * Generado y administrado desde el backend.
   */
  @PrimaryColumn('uuid')
  id!: string;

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
    type: 'timestamptz',
    name: '_created_at',
  })
  createdAt!: Date;

  /*
   * Fecha y hora de última actualización.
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
