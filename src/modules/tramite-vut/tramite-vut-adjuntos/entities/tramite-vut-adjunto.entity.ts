import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { RequisitoEntregado } from '../../requisito-entregado/entities/requisito-entregado.entity';

@Entity({ schema: 'tramite_vut', name: 'adjunto' })
export class TramiteAdjunto {
  @PrimaryGeneratedColumn('uuid') id!: string;

  @Column({ type: 'uuid', name: 'requisito_entregado_id' })
  requisito_entregado_id!: string;
  @ManyToOne(() => RequisitoEntregado, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'requisito_entregado_id' })
  requisito_entregado!: RequisitoEntregado;

  @Column({ type: 'varchar', length: 255, name: 'nombre_origen' })
  nombre_origen!: string;
  @Column({ type: 'varchar', length: 255, name: 'nombre_archivo' })
  nombre_archivo!: string;
  @Column({ type: 'varchar', length: 500 }) ruta!: string;
  @Column({ type: 'varchar', length: 150, name: 'mime_type' })
  mime_type!: string;
  @Column({ type: 'varchar', length: 15 }) extension!: string;
  @Column({ type: 'text', nullable: true }) descripcion!: string | null;
  @Column({ type: 'varchar', length: 20, default: 'ACTIVO' }) estado!: string;

  @Column({ type: 'timestamptz', name: '_created_at', default: () => 'now()' })
  created_at!: Date;
  @Column({ type: 'timestamptz', name: '_updated_at', nullable: true })
  updated_at!: Date | null;
  @Column({ type: 'timestamptz', name: '_deleted_at', nullable: true })
  deleted_at!: Date | null;
  @Column({ type: 'uuid', name: '_user_created' }) user_created!: string;
  @Column({ type: 'uuid', name: '_user_update', nullable: true }) user_update!:
    string | null;
  @Column({ type: 'uuid', name: '_user_delete', nullable: true }) user_delete!:
    string | null;
}
