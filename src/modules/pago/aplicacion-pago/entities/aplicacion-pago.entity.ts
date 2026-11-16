/**
 * Módulo: Pagos - Gestión de Recaudaciones
 * Archivo: aplicacion-pago.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad AplicacionPago,
 * correspondiente a la tabla aplicacion_pago del esquema pago.
 *
 * Desarrollado por: Missael Apaza - Fecha: 15/11/2026
 */

import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';

import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { CalculoTributario } from 'src/modules/tributaria/calculo-tributario/entities/calculo-tributario.entity';

/**
 * Entidad AplicacionPago.
 * Representa la distribución del importe de un pago
 * hacia una liquidación de servicios o un cálculo tributario.
 *
 * Cada aplicación corresponde exclusivamente a un destino.
 *
 * Desarrollado por: Missael Apaza - Fecha: 15/11/2026
 */

@Entity({ schema: 'pago', name: 'aplicacion_pago' })
export class AplicacionPago {
  /*
   * Identificador único de la aplicación.
   * Generado y administrado desde el backend.
   */
  @PrimaryColumn('uuid')
  id!: string;

  /*
   * Identificador del pago relacionado.
   */
  @Column({
    type: 'uuid',
    name: 'pago_id',
  })
  pago_id!: string;

  /*
   * Relación con el pago.
   */
  @ManyToOne(() => Pago, {
    nullable: false,
  })
  @JoinColumn({
    name: 'pago_id',
    referencedColumnName: 'id',
  })
  pago!: Pago;

  /*
   * Identificador de la liquidación relacionada.
   * Se utiliza cuando la aplicación corresponde
   * a un trámite de servicios.
   */
  @Column({
    type: 'uuid',
    name: 'liquidacion_id',
    nullable: true,
  })
  liquidacion_id!: string | null;

  /*
   * Relación con la liquidación.
   */
  @ManyToOne(() => Liquidacion, {
    nullable: true,
  })
  @JoinColumn({
    name: 'liquidacion_id',
    referencedColumnName: 'id',
  })
  liquidacion!: Liquidacion | null;

  /*
   * Identificador del cálculo tributario relacionado.
   * Se utiliza cuando la aplicación corresponde
   * a una obligación tributaria.
   */
  @Column({
    type: 'uuid',
    name: 'calculo_id',
    nullable: true,
  })
  calculo_id!: string | null;

  /*
   * Relación con el cálculo tributario.
   */
  @ManyToOne(() => CalculoTributario, {
    nullable: true,
  })
  @JoinColumn({
    name: 'calculo_id',
    referencedColumnName: 'id',
  })
  calculo!: CalculoTributario | null;

  /*
   * Importe aplicado al destino correspondiente.
   */
  @Column({
    type: 'numeric',
    name: 'monto',
    precision: 14,
    scale: 2,
  })
  monto!: string;

  /*
   * Fecha y hora de registro de la aplicación.
   * Administrada desde el backend.
   */
  @Column({
    type: 'timestamptz',
    name: 'fecha',
  })
  fecha!: Date;

  /*
   * Estado del registro: ACTIVO / INACTIVO.
   */
  @Column({
    type: 'varchar',
    name: 'estado',
    length: 10,
    default: 'ACTIVO',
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
