import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { IngresoTramite } from 'src/modules/tramite-vut/ingreso-tramite/entities/ingreso-tramite.entity';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';

@Entity({ schema: 'tramite_vut', name: 'liquidacion' })
@Unique('uq_vut_nro_liquidacion', ['nro_liquidacion'])
export class Liquidacion {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'uuid', name: 'ingreso_tramite_id' })
  ingreso_tramite_id!: string;
  @ManyToOne(() => IngresoTramite, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ingreso_tramite_id' })
  ingreso_tramite!: IngresoTramite;
  @Column({ type: 'varchar', length: 30, name: 'nro_liquidacion' })
  nro_liquidacion!: string;
  @Column({ type: 'date', default: () => 'CURRENT_DATE' }) fecha!: string;
  @Column({
    type: 'uuid',
    name: 'pago_id',
    nullable: true,
  })
  pago_id!: string | null;
  @ManyToOne(() => Pago, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'pago_id', referencedColumnName: 'id' })
  pago!: Pago | null;
  @Column({ type: 'numeric', precision: 14, scale: 2 })
  monto_total!: string;
  @Column({ type: 'text', nullable: true }) observacion!: string | null;
  @Column({ type: 'varchar', length: 30, default: 'PENDIENTE' })
  estado_liquidacion!: string;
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

  // Tipos antiguos solo para módulos de compatibilidad que ya no se cargan.
  declare tramite_id: string;
  tramites_id!: string;
  usuarios_id!: string;
  usuario_id!: string;
  usuario_creador_id!: string;
  usuarios_created_id!: string;
  usuarios_delete_id!: string | null;
  usuarios_update_id!: string | null;
  declare tramite: import('src/modules/tramite/tramite/entities/tramite.entity').Tramite;
  declare usuario: import('src/modules/seguridad/usuario/entities/usuario.entity').Usuario;
  declare usuarioCreador: import('src/modules/seguridad/usuario/entities/usuario.entity').Usuario;
  declare usuarioActualizador:
    | import('src/modules/seguridad/usuario/entities/usuario.entity').Usuario
    | null;
  declare usuarioEliminador:
    | import('src/modules/seguridad/usuario/entities/usuario.entity').Usuario
    | null;
  declare fecha_liquidacion: Date;
  declare createdAt: Date;
  declare updatedAt: Date;
  declare deletedAt: Date | null;
  declare forma_pago: string | null;
  declare glosa: string | null;
  declare anulado: boolean;
  declare motivo_anulacion: string | null;
  declare observaciones: string | null;
  declare detalles: import('src/modules/tramite-vut/liquidicacion-detalle/entities/liquidicacion-detalle.entity').LiquidacionDetalle[];
}
