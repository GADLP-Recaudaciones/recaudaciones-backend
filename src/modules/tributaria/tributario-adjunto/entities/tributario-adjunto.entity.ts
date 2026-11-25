import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Transmision } from '../../transmision/entities/transmision.entity';
import { RequisitoTransmision } from '../../requisito-transmision/entities/requisito-transmision.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Módulo: Tributaria - Adjunto
 * Archivo: tributario-adjunto.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.tributario_adjunto.
 * Almacena los metadatos de los archivos adjuntos a una transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'adjunto' })
export class TributarioAdjunto {
  /** Identificador UUID del adjunto. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** FK a la transmisión. */
  @Column({ type: 'uuid', name: 'transmision_id' })
  transmision_id!: string;

  /** Relación con la transmisión. */
  @ManyToOne(() => Transmision, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'transmision_id', referencedColumnName: 'id' })
  transmision!: Transmision;

  /** Requisito al que pertenece el archivo, según el modelo Tributaria vigente. */
  @Column({ type: 'uuid', name: 'requisito_entregado_id', nullable: true })
  requisito_entregado_id!: string | null;

  @ManyToOne(() => RequisitoTransmision, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'requisito_entregado_id', referencedColumnName: 'id' })
  requisito_entregado!: RequisitoTransmision | null;

  /** Nombre original del archivo. */
  @Column({ type: 'varchar', length: 255, name: 'nombre_origen' })
  nombre_origen!: string;

  /** Nombre con el que se guardó el archivo. */
  @Column({ type: 'varchar', length: 255, name: 'nombre_archivo' })
  nombre_archivo!: string;

  /** Ruta del archivo en el servidor. */
  @Column({ type: 'text' })
  ruta!: string;

  /** Tipo MIME del archivo. */
  @Column({ type: 'varchar', length: 100, name: 'mime_type' })
  mime_type!: string;

  /** Tamaño del archivo en bytes. */
  @Column({ type: 'integer', name: 'tamano', nullable: true })
  tamanio!: number | null;

  /** Descripción opcional del adjunto. */
  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  /** Orden de presentación del adjunto. */
  @Column({ type: 'integer', default: 1 })
  orden!: number;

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
