/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-requisito.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad ArancelRequisito,
 * correspondiente a la tabla arancel_requisito del esquema catalogo.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ArancelDetalle } from '../../arancel-detalle/entities/arancel-detalle.entity';
import { Requisito } from 'src/modules/catalogo/requisito/entities/requisito.entity';

/**
 * Entidad ArancelRequisito.
 * Representa los requisitos asociados a un detalle de arancel,
 * permitiendo establecer si cada requisito es obligatorio
 * y definir su orden de presentación.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@Entity({ schema: 'arancel', name: 'arancel_requisito' })
@Index(
  'UQ_arancel_requisito_detalle_requisito',
  ['arancel_detalle_id', 'requisito_id'],
  { unique: true },
)
export class ArancelRequisito {
  /*
   * Identificador único del requisito del arancel.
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
   * Identificador del requisito relacionado.
   */
  @Column({
    type: 'uuid',
    name: 'requisito_id',
  })
  requisito_id!: string;

  /*
   * Relación con la entidad Requisito.
   */
  @ManyToOne(() => Requisito, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'requisito_id',
    referencedColumnName: 'id',
  })
  requisito!: Requisito;

  /*
   * Orden de presentación del requisito.
   */
  @Column({
    type: 'smallint',
    name: 'orden',
  })
  orden!: number;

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
