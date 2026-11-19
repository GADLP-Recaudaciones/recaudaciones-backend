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

@Entity({ schema: 'arancel_prueba', name: 'arancel_requisito' })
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
   * Indica si el requisito es obligatorio.
   */
  @Column({
    type: 'boolean',
    name: 'obligado',
    default: true,
  })
  obligado!: boolean;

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
