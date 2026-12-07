import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  OneToMany,
} from 'typeorm';

import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { TipoTramite } from '../../tipo-tramite/entities/tipo-tramite.entity';
import { TramitePersona } from '../../tramite-persona/entities/tramite-persona.entity';

/** Expediente principal definido por la estructura VUT. */
@Entity({ schema: 'tramite', name: 'tramite' })
@Unique('uq_tramite_nro_tramite', ['nro_tramite'])
export class Tramite {
  // ==========================================
  // 1. PRIMARY KEY
  // ==========================================

  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // ==========================================
  // 2. FOREIGN KEYS Y RELACIONES
  // ==========================================

  @Column({ type: 'uuid', name: 'tipo_tramite_id' })
  tipo_tramite_id!: string;

  @ManyToOne(() => TipoTramite, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'tipo_tramite_id', referencedColumnName: 'id' })
  tipo_tramite!: TipoTramite;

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

  @Column({
    type: 'date',
    name: 'fecha_ingreso',
    default: () => 'CURRENT_DATE',
  })
  fecha_ingreso!: string;

  @Column({ type: 'varchar', length: 30, name: 'nro_tramite' })
  nro_tramite!: string;

  @Column({ type: 'integer' })
  gestion!: number;

  @Column({ type: 'text', nullable: true })
  observaciones!: string | null;

  @Column({ type: 'varchar', length: 40, default: 'REGISTRADO' })
  estado_tramite!: string;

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

  @Column({ type: 'uuid', name: '_user_update', nullable: true })
  user_update!: string | null;

  @Column({ type: 'uuid', name: '_user_delete', nullable: true })
  user_delete!: string | null;

  // Propiedades declaradas solo para que los módulos VUT retirados del AppModule
  // sigan tipando mientras se eliminan sus controladores antiguos.

  declare arancel_det_id: string | null;
  declare solicitante_natural_id: string | null;
  declare solicitante_juridica_id: string | null;
  declare tramite_padre_id: string | null;
  declare usuario_creador_id: string;
  declare usuario_actualizador_id: string | null;
  declare usuario_eliminador_id: string | null;
  declare correlativo: number;
  declare cod_ci: string | null;
  declare nombre_solicitante: string;
  declare direccion: string | null;
  declare telefono: string | null;
  declare fecha_cierre: Date | null;
  declare usuario_creador: Usuario;
  declare usuario_actualizador: Usuario | null;
  declare usuario_eliminador: Usuario | null;
  declare tramite_padre: Tramite | null;
  declare tramites_derivados: Tramite[];
  declare createdAt: Date;
  declare updatedAt: Date | null;
  declare deletedAt: Date | null;

  @OneToMany(() => TramitePersona, (tramitePersona) => tramitePersona.tramite)
  personas!: TramitePersona[];
}
