import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

import { ArancelDetalle } from '../../arancel-detalle/entities/arancel-detalle.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

@Entity({
  schema: 'arancel',
  name: 'arancel_detalle_relacion',
})
@Unique('UQ_arancel_detalle_relacion', ['padre_id', 'hijo_id'])
export class ArancelDetalleRelacion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // Arancel padre
  @Column({ type: 'uuid', name: 'arancel_detalle_padre_id' })
  padre_id!: string;

  @ManyToOne(() => ArancelDetalle, (detalle) => detalle.hijos, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'arancel_detalle_padre_id',
    referencedColumnName: 'id',
  })
  padre!: ArancelDetalle;

  // Arancel hijo
  @Column({ type: 'uuid', name: 'arancel_detalle_hijo_id' })
  hijo_id!: string;

  @ManyToOne(() => ArancelDetalle, (detalle) => detalle.padres, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'arancel_detalle_hijo_id',
    referencedColumnName: 'id',
  })
  hijo!: ArancelDetalle;

  // Tipo de relación
  @Column({
    type: 'varchar',
    name: 'tipo_relacion',
    length: 20,
  })
  tipo_relacion!: string;

  // Estado
  @Column({
    type: 'varchar',
    name: 'estado',
    length: 10,
    default: 'ACTIVO',
  })
  estado!: string;

  // Auditoría
  @Column({
    type: 'timestamp',
    name: '_created_at',
  })
  _created_at!: Date;

  @Column({
    type: 'timestamp',
    name: '_updated_at',
    nullable: true,
  })
  _updated_at!: Date | null;

  @Column({
    type: 'timestamptz',
    name: '_deleted_at',
    nullable: true,
  })
  _deleted_at!: Date | null;

  @Column({
    type: 'varchar',
    name: '_user_created',
  })
  _user_created!: string;

  @ManyToOne(() => Usuario, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_created',
    referencedColumnName: 'id',
  })
  _user_created_relacion!: Usuario;

  @Column({
    type: 'varchar',
    name: '_user_update',
    nullable: true,
  })
  _user_update!: string | null;

  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_update',
    referencedColumnName: 'id',
  })
  _user_update_relacion!: Usuario | null;

  @Column({
    type: 'varchar',
    name: '_user_delete',
    nullable: true,
  })
  _user_delete!: string | null;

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
