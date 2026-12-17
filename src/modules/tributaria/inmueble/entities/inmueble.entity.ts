import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Municipio } from 'src/modules/catalogo/municipio/entities/municipio.entity';
import {
  Column,
  Entity,
  JoinColumn,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Módulo: Tributaria - Inmueble
 * Archivo: inmueble.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.inmueble.
 * Representa un bien inmueble (casa, terreno, propiedad).
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'inmueble' })
@Index('uq_tributaria_inmueble_numero', ['numero_inmueble'], { unique: true })
export class Inmueble {
  /** Identificador UUID del inmueble. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** Municipio seleccionado como referencia geográfica. */
  @Column({ type: 'uuid', name: 'municipio_id', nullable: true })
  municipio_id!: string | null;

  @ManyToOne(() => Municipio, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'municipio_id', referencedColumnName: 'id' })
  municipio!: Municipio | null;

  /** Número único utilizado para identificar y buscar el inmueble. */
  @Column({ type: 'varchar', length: 50, name: 'numero_inmueble' })
  numero_inmueble!: string;

  /** Código catastral del inmueble. */
  @Column({
    type: 'varchar',
    length: 50,
    name: 'codigo_catastral',
    nullable: true,
  })
  codigo_catastral!: string | null;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    name: 'superficie_transferida',
    nullable: true,
  })
  superficie_transferida!: string | null;

  /** Folio real del inmueble. */
  @Column({ type: 'varchar', length: 80, name: 'folio_real', nullable: true })
  folio_real!: string | null;

  /** Dirección del inmueble. */
  @Column({ type: 'varchar', length: 250 })
  direccion!: string;

  /** Coordenadas geográficas WGS84 del inmueble. */
  @Column({ type: 'numeric', precision: 10, scale: 7, nullable: true })
  latitud!: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 7, nullable: true })
  longitud!: string | null;

  /** Localidad del inmueble. */
  @Column({ type: 'varchar', length: 150, nullable: true })
  localidad!: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  zona!: string | null;

  /** Superficie total del inmueble. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    name: 'superficie_total',
  })
  superficie_total!: string;

  @Column({
    type: 'varchar',
    length: 80,
    name: 'tipo_inmueble',
    nullable: true,
  })
  tipo_inmueble!: string | null;

  @Column({
    type: 'varchar',
    length: 30,
    name: 'unidad_medida',
    nullable: true,
  })
  unidad_medida!: string | null;

  /** Ámbito del inmueble: URBANO o RURAL. */
  @Column({
    type: 'varchar',
    length: 20,
    name: 'ambito',
    nullable: true,
  })
  ambito!: string | null;

  /** Valor catastral del inmueble. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    name: 'valor_catastral',
    nullable: true,
  })
  valor_catastral!: string | null;

  /** Gestión (año) del inmueble. */
  @Column({ type: 'smallint', name: 'gestion_catastro' })
  gestion_catastro!: number;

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