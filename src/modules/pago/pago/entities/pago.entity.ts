/**
 * Módulo: Pagos - Gestión de Recaudaciones
 * Archivo: pago.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad Pago,
 * correspondiente a la tabla pago del esquema pago.
 *
 * Desarrollado por: Missael Apaza - Fecha: 15/11/2026
 */

import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { CuentaBancaria } from 'src/modules/catalogo/cuenta-bancaria/entities/cuenta-bancaria.entity';

import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Cotizacion } from 'src/modules/tramite-vut/cotizacion/entities/cotizacion.entity';

/**
 * Entidad Pago.
 * Representa el ingreso de dinero registrado en el sistema,
 * incluyendo su información de comprobante y verificación.
 *
 * Un pago puede estar relacionado con una cotización,
 * pero no equivale necesariamente a una aplicación de fondos.
 *
 * Desarrollado por: Missael Apaza - Fecha: 15/11/2026
 */

@Entity({ schema: 'pago', name: 'pago' })
export class Pago {
  /*
   * Identificador único del pago.
   * Generado y administrado desde el backend.
   */
  @PrimaryColumn('uuid')
  id!: string;

  /*
   * Identificador de la cotización relacionada.
   */
  @Column({
    type: 'uuid',
    name: 'cotizacion_id',
    nullable: true,
  })
  cotizacion_id!: string | null;

  /*
   * Relación con la cotización.
   */
  @ManyToOne(() => Cotizacion, {
    nullable: true,
  })
  @JoinColumn({
    name: 'cotizacion_id',
    referencedColumnName: 'id',
  })
  cotizacion!: Cotizacion | null;

  /*
   * Tipo o medio de pago utilizado.
   */
  @Column({
    type: 'varchar',
    name: 'tipo',
    length: 30,
  })
  tipo!: string;

  /*
   * Importe registrado del pago.
   */
  @Column({
    type: 'numeric',
    name: 'monto',
    precision: 14,
    scale: 2,
  })
  monto!: string;

  /*
   * Fecha y hora en que se realizó el pago.
   */
  @Column({
    type: 'timestamptz',
    name: 'fecha_pago',
  })
  fecha_pago!: Date;

  /*
   * Identificador de la cuenta bancaria de destino.
   */
  @Column({
    type: 'uuid',
    name: 'cuenta_destino_id',
    nullable: true,
  })
  cuenta_destino_id!: string | null;

  /*
   * Relación con la cuenta bancaria de destino.
   */
  @ManyToOne(() => CuentaBancaria, {
    nullable: true,
  })
  @JoinColumn({
    name: 'cuenta_destino_id',
    referencedColumnName: 'id',
  })
  cuenta_destino!: CuentaBancaria | null;

  /*
   * Número del comprobante de pago.
   */
  @Column({
    type: 'varchar',
    name: 'nro_comprobante',
    length: 70,
    nullable: true,
  })
  nro_comprobante!: string | null;

  /*
   * Número de transacción del canal de pago.
   */
  @Column({
    type: 'varchar',
    name: 'nro_transaccion',
    length: 70,
    nullable: true,
  })
  nro_transaccion!: string | null;

  /*
   * Estado funcional del pago.
   * PENDIENTE / CONFIRMADO / RECHAZADO.
   */
  @Column({
    type: 'varchar',
    name: 'estado_pago',
    length: 20,
  })
  estado_pago!: string;

  /*
   * Identificador del usuario que verificó el pago.
   */
  @Column({
    type: 'uuid',
    name: 'verificado_por_id',
    nullable: true,
  })
  verificado_por_id!: string | null;

  /*
   * Relación con el usuario verificador.
   */
  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'verificado_por_id',
    referencedColumnName: 'id',
  })
  verificado_por!: Usuario | null;

  /*
   * Fecha y hora de verificación del pago.
   */
  @Column({
    type: 'timestamptz',
    name: 'fecha_verificacion',
    nullable: true,
  })
  fecha_verificacion!: Date | null;

  /*
   * Referencia informativa del sistema SIGEP.
   */
  @Column({
    type: 'varchar',
    name: 'referencia_sigep',
    length: 100,
    nullable: true,
  })
  referencia_sigep!: string | null;

  /*
   * Observaciones generales del pago.
   */
  @Column({
    type: 'text',
    name: 'observaciones',
    nullable: true,
  })
  observaciones!: string | null;

  /*
   * Estado del registro: ACTIVO / INACTIVO.
   */
  @Column({
    type: 'varchar',
    name: 'estado',
    length: 10,
  })
  estado!: string;

  /*
   * Fecha y hora de creación.
   * Administrada desde el backend.
   */
  @Column({
    type: 'timestamptz',
    name: '_created_at',
  })
  createdAt!: Date;

  /*
   * Fecha y hora de última actualización.
   * Administrada desde el backend.
   */
  @Column({
    type: 'timestamptz',
    name: '_updated_at',
    nullable: true,
  })
  updatedAt!: Date | null;

  /*
   * Fecha y hora de eliminación lógica.
   */
  @Column({
    type: 'timestamptz',
    name: '_deleted_at',
    nullable: true,
  })
  deletedAt!: Date | null;

  /*
   * Identificador del usuario creador.
   */
  @Column({
    type: 'uuid',
    name: 'usuario_creador_id',
  })
  usuario_creador_id!: string;

  /*
   * Relación con el usuario creador.
   */
  @ManyToOne(() => Usuario, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'usuario_creador_id',
    referencedColumnName: 'id',
  })
  usuario_creador!: Usuario;

  /*
   * Identificador del usuario actualizador.
   */
  @Column({
    type: 'uuid',
    name: 'usuario_actualizador_id',
    nullable: true,
  })
  usuario_actualizador_id!: string | null;

  /*
   * Relación con el usuario actualizador.
   */
  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'usuario_actualizador_id',
    referencedColumnName: 'id',
  })
  usuario_actualizador!: Usuario | null;

  /*
   * Identificador del usuario que realizó la baja lógica.
   */
  @Column({
    type: 'uuid',
    name: 'usuario_eliminador_id',
    nullable: true,
  })
  usuario_eliminador_id!: string | null;

  /*
   * Relación con el usuario que realizó la baja lógica.
   */
  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'usuario_eliminador_id',
    referencedColumnName: 'id',
  })
  usuario_eliminador!: Usuario | null;
}
