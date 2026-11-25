import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { IngresoTramite } from '../../ingreso-tramite/entities/ingreso-tramite.entity';
import { ArancelRequisito } from 'src/modules/arancel/arancel-requisito/entities/arancel-requisito.entity';
import { TramiteAdjunto } from 'src/modules/tramite-vut/tramite-vut-adjuntos/entities/tramite-vut-adjunto.entity';

@Entity({ schema: 'tramite_vut', name: 'requisito_entregado' })
@Unique('uq_vut_requisito_entregado_ingreso_arancel', [
  'ingreso_tramite_id',
  'arancel_requisito_id',
])
export class RequisitoEntregado {
  @PrimaryGeneratedColumn('uuid') id!: string;

  @Column({ type: 'uuid', name: 'ingreso_tramite_id' })
  ingreso_tramite_id!: string;
  @ManyToOne(() => IngresoTramite, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ingreso_tramite_id' })
  ingreso_tramite!: IngresoTramite;

  @Column({ type: 'uuid', name: 'arancel_requisito_id' })
  arancel_requisito_id!: string;
  @ManyToOne(() => ArancelRequisito, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'arancel_requisito_id' })
  arancel_requisito!: ArancelRequisito;
  @OneToMany(() => TramiteAdjunto, (adjunto) => adjunto.requisito_entregado)
  adjuntos!: TramiteAdjunto[];

  @Column({ type: 'varchar', length: 30, default: 'PENDIENTE' })
  estado_revision!: string;
  @Column({ type: 'text', nullable: true }) observacion!: string | null;
  @Column({ type: 'varchar', length: 20, default: 'ACTIVO' }) estado!: string;

  @Column({ type: 'timestamptz', name: '_created_at', default: () => 'now()' })
  created_at!: Date;
  @Column({ type: 'timestamptz', name: '_updated_at', nullable: true })
  updated_at!: Date | null;
  @Column({ type: 'timestamptz', name: '_deleted_at', nullable: true })
  deleted_at!: Date | null;
  @Column({ type: 'uuid', name: '_user_created' }) user_created!: string;
  @Column({ type: 'uuid', name: '_user_update', nullable: true }) user_update!:
    string | null;
  @Column({ type: 'uuid', name: '_user_delete', nullable: true }) user_delete!:
    string | null;
}
