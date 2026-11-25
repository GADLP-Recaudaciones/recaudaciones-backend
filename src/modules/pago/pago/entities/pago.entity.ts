import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CuentaBancaria } from 'src/modules/catalogo/cuenta-bancaria/entities/cuenta-bancaria.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';

@Entity({ schema: 'pago', name: 'pago' })
export class Pago {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'uuid', name: 'tramite_id' }) tramite_id!: string;
  @ManyToOne(() => Tramite, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'tramite_id' }) tramite!: Tramite;
  @Column({ type: 'uuid', name: 'cuenta_bancaria_id' }) cuenta_bancaria_id!: string;
  @ManyToOne(() => CuentaBancaria, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'cuenta_bancaria_id' }) cuenta_bancaria!: CuentaBancaria;
  @Column({ type: 'numeric', precision: 14, scale: 2 }) monto!: string;
  @Column({ type: 'date' }) fecha!: string;
  @Column({ type: 'varchar', length: 80, nullable: true }) nro_comprobante!: string | null;
  @Column({ type: 'varchar', length: 80, nullable: true }) nro_transaccion!: string | null;
  @Column({ type: 'text', nullable: true }) observacion!: string | null;
  @Column({ type: 'varchar', length: 30, default: 'PENDIENTE' }) estado!: string;
  @Column({ type: 'timestamptz', name: '_created_at', default: () => 'now()' }) created_at!: Date;
  @Column({ type: 'timestamptz', name: '_updated_at', nullable: true }) updated_at!: Date | null;
  @Column({ type: 'timestamptz', name: '_deleted_at', nullable: true }) deleted_at!: Date | null;
  @Column({ type: 'uuid', name: '_user_created' }) user_created!: string;
  @Column({ type: 'uuid', name: '_user_update', nullable: true }) user_update!: string | null;
  @Column({ type: 'uuid', name: '_user_delete', nullable: true }) user_delete!: string | null;

  // Declaraciones de compatibilidad con el servicio anterior ya retirado.
  declare cotizacion_id: string | null;
  declare cotizacion: import('src/modules/tramite-vut/cotizacion/entities/cotizacion.entity').Cotizacion | null;
  declare tipo: string;
  declare fecha_pago: Date;
  declare cuenta_destino_id: string | null;
  declare cuenta_destino: CuentaBancaria | null;
  declare estado_pago: string;
  declare verificado_por_id: string | null;
  declare verificado_por: import('src/modules/seguridad/usuario/entities/usuario.entity').Usuario | null;
  declare fecha_verificacion: Date | null;
  declare referencia_sigep: string | null;
  declare observaciones: string | null;
  declare usuario_creador_id: string;
  declare usuario_creador: import('src/modules/seguridad/usuario/entities/usuario.entity').Usuario;
  declare usuario_actualizador_id: string | null;
  declare usuario_actualizador: import('src/modules/seguridad/usuario/entities/usuario.entity').Usuario | null;
  declare usuario_eliminador_id: string | null;
  declare usuario_eliminador: import('src/modules/seguridad/usuario/entities/usuario.entity').Usuario | null;
  declare createdAt: Date;
  declare updatedAt: Date | null;
  declare deletedAt: Date | null;
}
