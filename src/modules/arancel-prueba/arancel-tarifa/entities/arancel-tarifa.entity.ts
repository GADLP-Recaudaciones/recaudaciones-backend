/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-tarifa.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad ArancelTarifa,
 * correspondiente a la tabla arancel_tarifa del esquema catalogo.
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
import { ArancelDetalle } from '../../arancel-detalle/entities/arancel-detalle.entity';

/**
 * Entidad ArancelTarifa.
 * Representa las tarifas económicas asociadas a un detalle de arancel,
 * permitiendo establecer montos y períodos de vigencia.
 *
 * Un detalle de arancel puede tener diferentes tarifas
 * de acuerdo con sus períodos de vigencia.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@Entity({ schema: 'arancel_prueba', name: 'arancel_tarifa' })
export class ArancelTarifa {
  /*
   * Identificador único de la tarifa.
   * Generado y administrado desde el backend.
   */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /*
   * Identificador del detalle del arancel relacionado.
   */
  @Column({
    type: 'uuid',
    name: 'arancel_detalle_id',
  })
  arancel_detalle_id!: string;

  /*
   * Relación con el detalle del arancel.
   */
  @ManyToOne(() => ArancelDetalle, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'arancel_detalle_id',
    referencedColumnName: 'id',
  })
  arancel_detalle!: ArancelDetalle;

  /*
   * Fecha desde la cual entra en vigencia la tarifa.
   */
  @Column({
    type: 'date',
    name: 'vigente_desde',
  })
  vigente_desde!: string;

  /*
   * Fecha hasta la cual tiene vigencia la tarifa.
   * Puede ser nula cuando la tarifa no tiene fecha de finalización.
   */
  @Column({
    type: 'date',
    name: 'vigente_hasta',
    nullable: true,
  })
  vigente_hasta!: string | null;

  /*
   * Monto económico de la tarifa.
   */
  @Column({
    type: 'numeric',
    name: 'monto',
    precision: 14,
    scale: 2,
  })
  monto!: string;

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
