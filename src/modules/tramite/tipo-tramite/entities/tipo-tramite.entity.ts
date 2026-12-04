import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Unique,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { UnidadOrganizacional } from 'src/modules/seguridad/unidad-organizacional/entities/unidad-organizacional.entity';

export const GRUPOS_TIPO_TRAMITE = ['ARANCEL', 'TRIBUTARIO'] as const;
export type GrupoTipoTramite = (typeof GRUPOS_TIPO_TRAMITE)[number];

@Entity({ schema: 'tramite', name: 'tipo_tramite' })
@Unique('uq_tipo_tramite_nombre', ['nombre'])
export class TipoTramite {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'unidad_organizacional_id', nullable: true })
  unidad_organizacional_id!: string | null;

  @ManyToOne(() => UnidadOrganizacional, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'unidad_organizacional_id',
    referencedColumnName: 'id',
  })
  unidad_organizacional!: UnidadOrganizacional | null;

  @Column({ type: 'varchar', length: 150 })
  nombre!: string;

  @Column({ type: 'varchar', length: 30, default: 'ARANCEL' })
  grupo!: GrupoTipoTramite;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVO' })
  estado!: string;

  @Column({
    type: 'timestamptz',
    name: '_created_at',
    default: () => 'now()',
  })
  _created_at!: Date;

  @Column({
    type: 'timestamptz',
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
    type: 'uuid',
    name: '_user_created',
  })
  _user_created!: string;

  @Column({
    type: 'uuid',
    name: '_user_update',
    nullable: true,
  })
  _user_update!: string | null;

  @Column({
    type: 'uuid',
    name: '_user_delete',
    nullable: true,
  })
  _user_delete!: string | null;
}
