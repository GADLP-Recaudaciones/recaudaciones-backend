import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ArancelDetalle } from '../../arancel-detalle/entities/arancel-detalle.entity';
import { ArancelCalculoDetalle } from '../../arancel-calculo-detalles/entities/arancel-calculo-detalle.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

@Entity({ schema: 'arancel', name: 'arancel_calculo' })
export class ArancelCalculo {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'arancel_detalle_id' })
  arancel_detalle_id!: string;

  @ManyToOne(() => ArancelDetalle, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'arancel_detalle_id',
    referencedColumnName: 'id',
  })
  arancel_detalle!: ArancelDetalle;

  @Column({
    type: 'varchar',
    length: 150,
    name: 'nombre',
  })
  nombre!: string;

  @Column({
    type: 'date',
    name: 'vigencia_desde',
  })
  vigencia_desde!: Date;

  @Column({
    type: 'date',
    name: 'vigencia_hasta',
    nullable: true,
  })
  vigencia_hasta!: Date | null;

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

  @OneToMany(() => ArancelCalculoDetalle, (detalle) => detalle.arancel_calculo)
  detalles!: ArancelCalculoDetalle[];
}
