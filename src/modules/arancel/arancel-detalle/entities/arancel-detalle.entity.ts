/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-detalle.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad ArancelDetalle,
 * correspondiente a la tabla arancel_detalle del esquema arancel.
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
  Unique,
  OneToMany,
} from 'typeorm';

import { UnidadEjecutora } from '../../unidad-ejecutora/entities/unidad-ejecutora.entity';
import { ArancelGeneral } from '../../arancel-general/entities/arancel-general.entity';
import { ArancelTarifa } from '../../arancel-tarifa/entities/arancel-tarifa.entity';
import { ArancelRequisito } from '../../arancel-requisito/entities/arancel-requisito.entity';

/**
 * Entidad ArancelDetalle.
 * Representa el detalle de un arancel general asociado a una
 * unidad ejecutora, incluyendo su número, descripción y monto variable.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@Entity({ schema: 'arancel', name: 'arancel_detalle' })
@Unique('UQ_arancel_detalle_general_unidad_nro', [
  'arancel_general_id',
  'unidad_ejecutora_id',
  'nro_arancel',
  'descripcion',
])
export class ArancelDetalle {
  /*
   * Identificador único del detalle del arancel.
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
   * Identificador del arancel detalle padre.
   * Es nullable porque no todos los aranceles tendrán un padre.
   */
  @Column({
    type: 'uuid',
    name: 'padre_id',
    nullable: true,
  })
  padre_id!: string | null;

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

  /**
   * Grupo del detalle del arancel.
   */
  @Column({
    name: 'grupo',
    type: 'varchar',
  })
  grupo!: string;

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

  @Column({
    type: 'numeric',
    name: 'monto',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  monto!: string | null;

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

  /*
   * Relación con el arancel detalle padre.
   */
  @ManyToOne(() => ArancelDetalle, (detalle) => detalle.hijos, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'padre_id',
    referencedColumnName: 'id',
  })
  padre!: ArancelDetalle | null;

  /*
   * Relación con los aranceles detalle hijos.
   */
  @OneToMany(() => ArancelDetalle, (detalle) => detalle.padre)
  hijos!: ArancelDetalle[];

  @OneToMany(() => ArancelTarifa, (tarifa) => tarifa.arancel_detalle)
  tarifas!: ArancelTarifa[];

  @OneToMany(
    () => ArancelRequisito,
    (arancelRequisito) => arancelRequisito.arancel_detalle,
  )
  requisitos!: ArancelRequisito[];
}
