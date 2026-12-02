import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { ArancelDetalle } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle.entity';

@Entity({ schema: 'tramite_vut', name: 'liquidacion_detalle' })
@Unique('uq_vut_liquidacion_detalle_arancel', [
  'liquidacion_id',
  'arancel_detalle_id',
])
export class DetalleLiquidacion {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'uuid', name: 'liquidacion_id' }) liquidacion_id!: string;
  @ManyToOne(() => Liquidacion, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'liquidacion_id' })
  liquidacion!: Liquidacion;
  @Column({ type: 'uuid', name: 'arancel_detalle_id' })
  arancel_detalle_id!: string;
  @ManyToOne(() => ArancelDetalle, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'arancel_detalle_id' })
  arancel_detalle!: ArancelDetalle;
  @Column({ type: 'integer' }) cantidad!: number;
  @Column({ type: 'numeric', precision: 16, scale: 2, nullable: true })
  monto_contrato!: string | null;
  @Column({ type: 'numeric', precision: 14, scale: 2 })
  precio_unitario!: string;
  @Column({ type: 'numeric', precision: 14, scale: 2 }) sub_total!: string;
  @Column({ type: 'varchar', length: 80, nullable: true }) codigo_certificado!:
    string | null;
  @Column({ type: 'varchar', length: 80, nullable: true }) codigo_resolucion!:
    string | null;
  @Column({ type: 'varchar', length: 100, nullable: true }) rango_vendidos!:
    string | null;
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
