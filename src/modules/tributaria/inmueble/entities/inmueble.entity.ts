import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { SubtipoTramite } from '../../subtipo-tramite/entities/subtipo-tramite.entity';
import {
  Column,
  Entity,
  JoinColumn,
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
export class Inmueble {
  /** Identificador UUID del inmueble. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** FK al subtipo de trámite. */
  @Column({ type: 'uuid', name: 'subtipo_tramite_id' })
  subtipo_tramite_id!: string;

  /** Relación con el subtipo de trámite. */
  @ManyToOne(() => SubtipoTramite, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'subtipo_tramite_id', referencedColumnName: 'id' })
  subtipo_tramite!: SubtipoTramite;

  /** Código catastral del inmueble. */
  @Column({ type: 'varchar', length: 50, name: 'codigo_catastral', nullable: true })
  codigo_catastral!: string | null;

  /** Folio real del inmueble. */
  @Column({ type: 'varchar', length: 80, name: 'folio_real', nullable: true })
  folio_real!: string | null;

  /** Dirección del inmueble. */
  @Column({ type: 'varchar', length: 250 })
  direccion!: string;

  /** Localidad del inmueble. */
  @Column({ type: 'varchar', length: 150, nullable: true })
  localidad!: string | null;

  /** Clasificación urbano/rural del inmueble. */
  @Column({ type: 'varchar', length: 10, name: 'urbano_rural' })
  urbano_rural!: string;

  /** Superficie total del inmueble. */
  @Column({ type: 'numeric', precision: 14, scale: 2, name: 'superficie_total' })
  superficie_total!: string;

  /** Tipo de vivienda del inmueble. */
  @Column({ type: 'varchar', length: 50, name: 'tipo_vivienda', nullable: true })
  tipo_vivienda!: string | null;

  /** Valor catastral del inmueble. */
  @Column({ type: 'numeric', precision: 14, scale: 2, name: 'valor_catastral', nullable: true })
  valor_catastral!: string | null;

  /** Gestión (año) del inmueble. */
  @Column({ type: 'smallint' })
  gestion!: number;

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