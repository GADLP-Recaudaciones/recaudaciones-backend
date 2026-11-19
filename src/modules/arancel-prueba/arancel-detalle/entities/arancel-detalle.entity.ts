/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-detalle.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad ArancelDetalle,
 * correspondiente a la tabla arancel_detalle del esquema catalogo.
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
} from 'typeorm';
import { UnidadEjecutora } from '../../unidad-ejecutora/entities/unidad-ejecutora.entity';
import { ArancelGeneral } from '../../arancel-general/entities/arancel-general.entity';

/**
 * Entidad ArancelDetalle.
 * Representa el detalle de un arancel general asociado a una
 * unidad ejecutora, incluyendo su número, descripción y monto variable.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@Entity({ schema: 'arancel_prueba', name: 'arancel_detalle' })
export class ArancelDetalle {
  /*
   * Identificador único del detalle del arancel.
   * Generado y administrado desde el backend.
   */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /*
   * Identificador del arancel general relacionado.
   */
  @Column({
    type: 'uuid',
    name: 'arancel_general_id',
  })
  arancel_general_id!: string;

  /*
   * Relación con el arancel general.
   */
  @ManyToOne(() => ArancelGeneral, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'arancel_general_id',
    referencedColumnName: 'id',
  })
  arancel_general!: ArancelGeneral;

  /*
   * Identificador de la unidad ejecutora relacionada.
   */
  @Column({
    type: 'uuid',
    name: 'unidad_ejecutora_id',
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
    name: 'unidad_ejecutora_id',
    referencedColumnName: 'id',
  })
  unidad_ejecutora!: UnidadEjecutora;

  /*
   * Número de identificación del arancel.
   */
  @Column({
    type: 'varchar',
    name: 'nro_arancel',
    length: 50,
  })
  nro_arancel!: string;

  /*
   * Descripción del detalle del arancel.
   */
  @Column({
    type: 'text',
    name: 'descripcion',
  })
  descripcion!: string;

  /*
   * Indica si el monto del arancel es variable.
   */
  @Column({
    type: 'boolean',
    name: 'monto_variable',
    default: false,
  })
  monto_variable!: boolean;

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
