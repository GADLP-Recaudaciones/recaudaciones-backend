/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-tarifa.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad ArancelTarifa,
 * correspondiente a la tabla arancel_tarifa del esquema catalogo.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
  Index,
} from 'typeorm';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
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

@Entity({ schema: 'arancel', name: 'arancel_tarifa' })
@Index(
  'UQ_arancel_tarifa_detalle_vigente_desde',
  ['arancel_detalle_id', 'vigente_desde'],
  { unique: true },
)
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
   * Tipo de tarifa:
   * FIJO / PORCENTAJE.
   */
  @Column({
    type: 'varchar',
    name: 'tipo',
    length: 20,
    default: 'FIJO',
  })
  tipo!: string;

  /*
   * Descripción de la tarifa.
   */
  @Column({
    type: 'text',
    name: 'descripcion',
    nullable: true,
  })
  descripcion!: string | null;

  /*
   * Tipo de moneda:
   * Bs / $us.
   */
  @Column({
    type: 'varchar',
    name: 'tipo_moneda',
    length: 10,
    default: 'Bs',
  })
  tipo_moneda!: string;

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
