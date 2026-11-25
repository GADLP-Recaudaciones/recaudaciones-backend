import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Transmision } from '../../transmision/entities/transmision.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Módulo: Tributaria - Sujeto de Transmisión
 * Archivo: sujeto-transmision.entity.ts
 * Descripción:
 * Define la estructura de la tabla tributaria.sujeto_transmision.
 * Representa a los participantes (comprador/vendedor) de una transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Entity({ schema: 'tributaria', name: 'actuantes_operacion' })
export class SujetoTransmision {
  /** Identificador UUID del sujeto de transmisión. */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  /** FK a la transmisión. */
  @Column({ type: 'uuid', name: 'liquidacion_id' })
  transmision_id!: string;

  /** Relación con la transmisión. */
  @ManyToOne(() => Transmision, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'liquidacion_id', referencedColumnName: 'id' })
  transmision!: Transmision;

  /** FK a la persona natural (opcional). */
  @Column({ type: 'uuid', name: 'persona_natural_id', nullable: true })
  persona_natural_id!: string | null;

  /** Relación con la persona natural. */
  @ManyToOne(() => PersonaNatural, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'persona_natural_id', referencedColumnName: 'id' })
  persona_natural!: PersonaNatural | null;

  /** FK a la persona jurídica (opcional). */
  @Column({ type: 'uuid', name: 'persona_juridica_id', nullable: true })
  persona_juridica_id!: string | null;

  /** Relación con la persona jurídica. */
  @ManyToOne(() => PersonaJuridica, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'persona_juridica_id', referencedColumnName: 'id' })
  persona_juridica!: PersonaJuridica | null;

  /** Rol del sujeto en la transmisión (ej. COMPRADOR, VENDEDOR). */
  @Column({ type: 'varchar', length: 15 })
  rol!: string;

  /** Parentesco del sujeto (opcional). */
  @Column({ type: 'varchar', length: 15, nullable: true })
  parentesco!: string | null;

  /** Porcentaje de participación (ej. 0.50000000 = 50%). */
  @Column({ type: 'numeric', precision: 9, scale: 8 })
  participacion!: string;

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
