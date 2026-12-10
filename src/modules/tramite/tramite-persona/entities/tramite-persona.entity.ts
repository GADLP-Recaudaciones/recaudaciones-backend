import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Tramite } from '../../tramite/entities/tramite.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Trámite / Personas
 * Archivo: tramite-persona.entity.ts
 * Descripción:
 * Representa la tabla tramite.tramite_persona.
 * Vincula personas naturales o jurídicas a un trámite indicando
 * si la persona es el titular del trámite (titular = true) o
 * un representante legal / no titular (titular = false).
 */
@Entity({ schema: 'tramite', name: 'tramite_persona' })
export class TramitePersona {
  // ==========================================
  // 1. PRIMARY KEY
  // ==========================================

  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // ==========================================
  // 2. FOREIGN KEYS Y RELACIONES
  // ==========================================

  @Column({ type: 'uuid', name: 'tramite_id' })
  tramite_id!: string;

  @ManyToOne(() => Tramite, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'tramite_id', referencedColumnName: 'id' })
  tramite!: Tramite;

  @Column({ type: 'uuid', name: 'persona_natural_id', nullable: true })
  persona_natural_id!: string | null;

  @ManyToOne(() => PersonaNatural, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'persona_natural_id', referencedColumnName: 'id' })
  persona_natural!: PersonaNatural | null;

  @Column({ type: 'uuid', name: 'persona_juridica_id', nullable: true })
  persona_juridica_id!: string | null;

  @ManyToOne(() => PersonaJuridica, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'persona_juridica_id', referencedColumnName: 'id' })
  persona_juridica!: PersonaJuridica | null;

  // ==========================================
  // 3. ATRIBUTOS
  // ==========================================

  /**
   * Indica si la persona vinculada es el titular del trámite.
   * Solo puede existir un titular activo por trámite.
   */
  @Column({ type: 'boolean', default: false })
  titular!: boolean;

  @Column({ type: 'text', nullable: true })
  observacion!: string | null;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVO' })
  estado!: string;

  // ==========================================
  // 4. AUDITORÍA
  // ==========================================

  @Column({ type: 'timestamptz', name: '_created_at', default: () => 'now()' })
  created_at!: Date;

  @Column({ type: 'timestamptz', name: '_updated_at', nullable: true })
  updated_at!: Date | null;

  @Column({ type: 'timestamptz', name: '_deleted_at', nullable: true })
  deleted_at!: Date | null;

  @Column({ type: 'uuid', name: '_user_created' })
  user_created!: string;

  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_created', referencedColumnName: 'id' })
  usuario_creador!: Usuario;

  @Column({ type: 'uuid', name: '_user_update', nullable: true })
  user_update!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_update', referencedColumnName: 'id' })
  usuario_actualizador!: Usuario | null;

  @Column({ type: 'uuid', name: '_user_delete', nullable: true })
  user_delete!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: '_user_delete', referencedColumnName: 'id' })
  usuario_eliminador!: Usuario | null;
}
