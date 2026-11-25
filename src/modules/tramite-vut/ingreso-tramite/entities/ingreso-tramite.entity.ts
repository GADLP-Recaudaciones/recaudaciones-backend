import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { ArancelDetalle } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle.entity';

@Entity({ schema: 'tramite_vut', name: 'ingreso_tramite' })
export class IngresoTramite {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'uuid', name: 'tramite_id' }) tramite_id!: string;
  @ManyToOne(() => Tramite, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'tramite_id' }) tramite!: Tramite;
  @Column({ type: 'uuid', name: 'arancel_detalle_id' }) arancel_detalle_id!: string;
  @ManyToOne(() => ArancelDetalle, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'arancel_detalle_id' }) arancel_detalle!: ArancelDetalle;
  @Column({ type: 'date', default: () => 'CURRENT_DATE' }) fecha!: string;
  @Column({ type: 'text', nullable: true }) observacion!: string | null;
  @Column({ type: 'varchar', length: 20, default: 'ACTIVO' }) estado!: string;
  @Column({ type: 'timestamptz', name: '_created_at', default: () => 'now()' }) created_at!: Date;
  @Column({ type: 'timestamptz', name: '_updated_at', nullable: true }) updated_at!: Date | null;
  @Column({ type: 'timestamptz', name: '_deleted_at', nullable: true }) deleted_at!: Date | null;
  @Column({ type: 'uuid', name: '_user_created' }) user_created!: string;
  @Column({ type: 'uuid', name: '_user_update', nullable: true }) user_update!: string | null;
  @Column({ type: 'uuid', name: '_user_delete', nullable: true }) user_delete!: string | null;
}
