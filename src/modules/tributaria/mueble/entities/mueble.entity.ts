import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import {
  Column,
  Entity,
  JoinColumn,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Módulo: Tributaria - Mueble
 * Archivo: mueble.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.mueble.
 * Representa un bien mueble (vehículo, maquinaria).
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'mueble' })
@Index('uq_tributaria_mueble_numero', ['numero_mueble'], { unique: true })
export class Mueble {
  /** Identificador UUID del mueble. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** Número único utilizado para identificar y buscar el mueble. */
  @Column({ type: 'varchar', length: 50, name: 'numero_mueble' })
  numero_mueble!: string;

  /** Tipo de bien mueble. */
  @Column({ type: 'varchar', length: 50, name: 'tipo_bien' })
  tipo_bien!: string;

  /** Descripción del bien mueble. */
  @Column({ type: 'varchar', length: 250 })
  descripcion!: string;

  /** Matrícula del bien mueble. */
  @Column({ type: 'varchar', length: 50, nullable: true })
  matricula!: string | null;

  /** Marca del bien mueble. */
  @Column({ type: 'varchar', length: 80, nullable: true })
  marca!: string | null;

  /** Modelo del bien mueble. */
  @Column({ type: 'varchar', length: 80, nullable: true })
  modelo!: string | null;

  /** Año del bien mueble. */
  @Column({ type: 'smallint', nullable: true })
  anio!: number | null;

  /** Placa del bien mueble. */
  @Column({ type: 'varchar', length: 20, nullable: true })
  placa!: string | null;

  /** Valor del bien mueble. */
  @Column({ type: 'numeric', precision: 14, scale: 2, nullable: true })
  valor!: string | null;

  /** Datos complementarios definidos por el tipo de bien. */
  @Column({ type: 'jsonb', nullable: true })
  detalle!: Record<string, unknown> | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true })
  eslora!: string | null;

  @Column({
    type: 'varchar',
    length: 120,
    name: 'material_construccion',
    nullable: true,
  })
  material_construccion!: string | null;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    name: 'potencia_motor',
    nullable: true,
  })
  potencia_motor!: string | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true })
  cilindrada!: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  procedencia!: string | null;

  @Column({ type: 'varchar', length: 50, name: 'tipo_casco', nullable: true })
  tipo_casco!: string | null;

  @Column({ type: 'varchar', length: 50, name: 'tipo_vehiculo', nullable: true })
  tipo_vehiculo!: string | null;

  /** Estado del registro: ACTIVO o INACTIVO. */
  @Column({ type: 'varchar', default: 'ACTIVO' })
  estado!: string;

  /** Fecha y hora de creación del registro. */
  @Column({
    type: 'timestamptz',
    name: '_created_at',
    default: () => 'clock_timestamp()',
  })
  createdAt!: Date;

  /** Fecha y hora de la última actualización. */
  @Column({
    type: 'timestamptz',
    name: '_updated_at',
    default: () => 'clock_timestamp()',
  })
  updatedAt!: Date;

  /** Fecha y hora de eliminación lógica. */
  @Column({
    type: 'timestamptz',
    name: '_deleted_at',
    nullable: true,
  })
  deletedAt!: Date | null;

  /** UUID del usuario que creó el registro. */
  @Column({ type: 'uuid', name: '_user_created' })
  _user_created!: string;

  /** Relación con el usuario creador. */
  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_created', referencedColumnName: 'id' })
  usuario_creador!: Usuario;

  /** UUID del usuario que actualizó el registro. */
  @Column({ type: 'uuid', name: '_user_update', nullable: true })
  _user_update!: string | null;

  /** Relación con el usuario actualizador. */
  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_update', referencedColumnName: 'id' })
  usuario_actualizador!: Usuario | null;

  /** UUID del usuario que inactivó el registro. */
  @Column({ type: 'uuid', name: '_user_delete', nullable: true })
  _user_delete!: string | null;

  /** Relación con el usuario eliminador. */
  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_delete', referencedColumnName: 'id' })
  usuario_eliminador!: Usuario | null;
}
