/**
 * Módulo: Gestión de Pagos
 * Archivo: pago.entity.ts
 * Descripción:
 * Define la estructura y relaciones de la entidad Pago,
 * correspondiente a la tabla pago del esquema pago.
 */

import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { CuentaBancaria } from 'src/modules/catalogo/cuenta-bancaria/entities/cuenta-bancaria.entity';
import { Banco } from 'src/modules/catalogo/banco/entities/banco.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';

@Entity({ schema: 'pago', name: 'pago' })
export class Pago {
  /*
   * Identificador único del pago.
   */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /*
   * Identificador del trámite relacionado.
   */
  @Column({
    type: 'uuid',
    name: 'tramite_id',
  })
  tramite_id!: string;

  /*
   * Relación con el trámite.
   */
  @ManyToOne(() => Tramite, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'tramite_id',
    referencedColumnName: 'id',
  })
  tramite!: Tramite;

  /*
   * Identificador de la cuenta bancaria receptora.
   */
  @Column({
    type: 'uuid',
    name: 'cuenta_bancaria_id',
  })
  cuenta_bancaria_id!: string;

  /*
   * Relación con la cuenta bancaria receptora.
   */
  @ManyToOne(() => CuentaBancaria, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'cuenta_bancaria_id',
    referencedColumnName: 'id',
  })
  cuenta_bancaria!: CuentaBancaria;

  /*
   * Identificador del banco de origen.
   */
  @Column({
    type: 'uuid',
    name: 'banco_origen_id',
    nullable: true,
  })
  banco_origen_id!: string | null;

  /*
   * Relación con el banco de origen.
   */
  @ManyToOne(() => Banco, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'banco_origen_id',
    referencedColumnName: 'id',
  })
  banco_origen!: Banco | null;

  /*
   * Monto del pago.
   */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
  })
  monto!: string;

  /*
   * Moneda del pago: BOB, USD, etc.
   */
  @Column({
    type: 'varchar',
    length: 3,
    default: 'BOB',
  })
  moneda!: string;

  /*
   * Fecha del registro del pago.
   */
  @Column({
    type: 'date',
    name: 'fecha',
  })
  fecha!: string;

  /*
   * Referencia única generada por el sistema
   * para identificar el pago.
   */
  @Column({
    type: 'varchar',
    name: 'referencia_pago',
    length: 100,
    unique: true,
  })
  referencia_pago!: string;

  /*
   * Número del comprobante de pago.
   */
  @Column({
    type: 'varchar',
    name: 'nro_comprobante',
    length: 80,
    nullable: true,
  })
  nro_comprobante!: string | null;

  /*
   * Número de transacción bancaria.
   */
  @Column({
    type: 'varchar',
    name: 'nro_transaccion',
    length: 80,
    nullable: true,
  })
  nro_transaccion!: string | null;

  /*
   * Tipo de pago:
   * QR, TRANSFERENCIA, DEPOSITO, VENTANILLA, OTRO.
   */
  @Column({
    type: 'varchar',
    name: 'tipo_pago',
    length: 30,
  })
  tipo_pago!: string;

  /*
   * Origen del registro:
   * MANUAL, WEBHOOK, API, IMPORTACION.
   */
  @Column({
    type: 'varchar',
    name: 'origen_registro',
    length: 20,
    default: 'MANUAL',
  })
  origen_registro!: string;

  /*
   * Estado del pago:
   * PENDIENTE, EN_VERIFICACION, CONFIRMADO,
   * OBSERVADO, RECHAZADO, EXPIRADO,
   * ANULADO, REEMBOLSADO.
   */
  @Column({
    type: 'varchar',
    name: 'estado_pago',
    length: 30,
    default: 'PENDIENTE',
  })
  estado_pago!: string;

  /*
   * Fecha y hora de la transacción bancaria.
   */
  @Column({
    type: 'timestamptz',
    name: 'fecha_transaccion',
    nullable: true,
  })
  fecha_transaccion!: Date | null;

  /*
   * Fecha y hora de confirmación del pago.
   */
  @Column({
    type: 'timestamptz',
    name: 'fecha_confirmacion',
    nullable: true,
  })
  fecha_confirmacion!: Date | null;

  /*
   * Nombre de la persona que realizó el pago.
   */
  @Column({
    type: 'varchar',
    name: 'nombre_pagador',
    length: 150,
    nullable: true,
  })
  nombre_pagador!: string | null;

  /*
   * Documento de identidad del pagador.
   */
  @Column({
    type: 'varchar',
    name: 'documento_pagador',
    length: 30,
    nullable: true,
  })
  documento_pagador!: string | null;

  /*
   * Cuenta bancaria de origen del dinero.
   */
  @Column({
    type: 'varchar',
    name: 'cuenta_origen',
    length: 50,
    nullable: true,
  })
  cuenta_origen!: string | null;
  /*
   * Fecha y hora de expiración del QR.
   */
  @Column({
    type: 'timestamptz',
    name: 'fecha_expiracion_qr',
    nullable: true,
  })
  fecha_expiracion_qr!: Date | null;

  /*
   * Observación general del pago.
   */
  @Column({
    type: 'text',
    name: 'observacion',
    nullable: true,
  })
  observacion!: string | null;

  /*
   * Motivo por el cual se rechazó el pago.
   */
  @Column({
    type: 'text',
    name: 'motivo_rechazo',
    nullable: true,
  })
  motivo_rechazo!: string | null;

  /*
   * Observaciones realizadas durante la verificación.
   */
  @Column({
    type: 'text',
    name: 'observacion_verificacion',
    nullable: true,
  })
  observacion_verificacion!: string | null;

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
   * Relación con el usuario que verificó el pago.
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
   * Estado del registro: ACTIVO / INACTIVO.
   */
  @Column({
    type: 'varchar',
    name: 'estado',
    length: 30,
    default: 'ACTIVO',
  })
  estado!: string;

  /*
   * Fecha de creación.
   */
  @Column({
    type: 'timestamptz',
    name: '_created_at',
    default: () => 'now()',
  })
  created_at!: Date;

  /*
   * Fecha de actualización.
   */
  @Column({
    type: 'timestamptz',
    name: '_updated_at',
    nullable: true,
  })
  updated_at!: Date | null;

  /*
   * Fecha de eliminación lógica.
   */
  @Column({
    type: 'timestamptz',
    name: '_deleted_at',
    nullable: true,
  })
  deleted_at!: Date | null;

  /*
   * Identificador del usuario creador.
   */
  @Column({
    type: 'uuid',
    name: '_user_created',
  })
  user_created!: string;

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
  user_created_relacion!: Usuario;

  /*
   * Identificador del usuario actualizador.
   */
  @Column({
    type: 'uuid',
    name: '_user_update',
    nullable: true,
  })
  user_update!: string | null;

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
  user_update_relacion!: Usuario | null;

  /*
   * Identificador del usuario que realizó la baja lógica.
   */
  @Column({
    type: 'uuid',
    name: '_user_delete',
    nullable: true,
  })
  user_delete!: string | null;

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
  user_delete_relacion!: Usuario | null;
}
