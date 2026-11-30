import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ArancelCalculo } from '../../arancel-calculo/entities/arancel-calculo.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

@Entity({ schema: 'arancel', name: 'arancel_calculo_detalle' })
export class ArancelCalculoDetalle {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'uuid',
    name: 'arancel_calculo_id',
  })
  arancel_calculo_id!: string;

  @ManyToOne(() => ArancelCalculo, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'arancel_calculo_id',
    referencedColumnName: 'id',
  })
  arancel_calculo!: ArancelCalculo;

  @Column({
    type: 'numeric',
    name: 'desde',
    precision: 15,
    scale: 2,
  })
  desde!: string;

  @Column({
    type: 'numeric',
    name: 'hasta',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  hasta!: string | null;

  // Porcentaje base: máximo 2 decimales.
  @Column({
    type: 'numeric',
    name: 'porcentaje_base',
    precision: 10,
    scale: 2,
  })
  porcentaje_base!: string;

  @Column({
    type: 'numeric',
    name: 'monto_base',
    precision: 15,
    scale: 2,
  })
  monto_base!: string;

  // Porcentaje excedente: máximo 2 decimales.
  @Column({
    type: 'numeric',
    name: 'porcentaje_excedente',
    precision: 10,
    scale: 2,
  })
  porcentaje_excedente!: string;

  @Column({
    type: 'integer',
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
    default: 'ACTIVO',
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
   * ID del usuario creador.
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
   * ID del usuario actualizador.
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
   * ID del usuario que realizó la baja lógica.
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
