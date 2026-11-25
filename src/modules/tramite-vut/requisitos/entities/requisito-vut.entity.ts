import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { ArancelDetalle } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle.entity';
import { Requisito } from 'src/modules/catalogo/requisito/entities/requisito.entity';

@Entity({ schema: 'tramite_vut', name: 'requisitos' })
@Unique('uq_vut_requisito_arancel_detalle', ['arancel_detalle_id', 'requisito_id'])
export class RequisitoVut {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'uuid', name: 'arancel_detalle_id' }) arancel_detalle_id!: string;
  @ManyToOne(() => ArancelDetalle, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'arancel_detalle_id' }) arancel_detalle!: ArancelDetalle;
  @Column({ type: 'uuid', name: 'requisito_id' }) requisito_id!: string;
  @ManyToOne(() => Requisito, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'requisito_id' }) requisito!: Requisito;
  @Column({ type: 'boolean', default: false }) entregado!: boolean;
  @Column({ type: 'text', nullable: true }) observacion!: string | null;
  @Column({ type: 'varchar', length: 20, default: 'ACTIVO' }) estado!: string;
  @Column({ type: 'timestamptz', name: '_created_at', default: () => 'now()' }) created_at!: Date;
  @Column({ type: 'timestamptz', name: '_updated_at', nullable: true }) updated_at!: Date | null;
  @Column({ type: 'timestamptz', name: '_deleted_at', nullable: true }) deleted_at!: Date | null;
  @Column({ type: 'uuid', name: '_user_created' }) user_created!: string;
  @Column({ type: 'uuid', name: '_user_update', nullable: true }) user_update!: string | null;
  @Column({ type: 'uuid', name: '_user_delete', nullable: true }) user_delete!: string | null;
}
