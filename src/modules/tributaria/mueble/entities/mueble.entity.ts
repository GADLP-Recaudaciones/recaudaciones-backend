import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import {
  Column,
  Entity,
  JoinColumn,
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
export class Mueble {
  /** Identificador UUID del mueble. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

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

  /** Detalle adicional en formato JSON. */
  @Column({ type: 'jsonb', nullable: true })
  detalle!: Record<string, unknown> | null;

  /** Ruta textual de referencia (para adjuntos). */
  @Column({ type: 'text', nullable: true })
  ruta!: string | null;

  /** Código catastral del bien mueble. */
  @Column({ type: 'varchar', length: 50, name: 'codigo_catastral', nullable: true })
  codigo_catastral!: string | null;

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