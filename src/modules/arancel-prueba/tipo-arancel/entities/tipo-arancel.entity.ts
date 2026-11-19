import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity({ schema: 'arancel_prueba', name: 'tipo_arancel' })
@Unique('UQ_tipo_arancel_codigo', ['codigo'])
export class TipoArancel {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'varchar',
    name: 'codigo',
    length: 100,
  })
  codigo!: string;

  @Column({
    type: 'varchar',
    name: 'nombre',
    length: 150,
  })
  nombre!: string;

  @Column({
    type: 'varchar',
    name: 'tipo',
    length: 50,
  })
  tipo!: string;

  @Column({
    type: 'varchar',
    name: 'grupo',
    length: 100,
  })
  grupo!: string;

  @Column({
    type: 'varchar',
    name: 'estado',
    length: 10,
  })
  estado!: string;

  @Column({ type: 'timestamptz', name: '_created_at' })
  createdAt!: Date;

  @Column({ type: 'timestamptz', name: '_updated_at', nullable: true })
  updatedAt!: Date | null;

  @Column({ type: 'timestamptz', name: '_deleted_at', nullable: true })
  deletedAt!: Date | null;

  @Column({ type: 'uuid', name: 'usuario_creador_id' })
  usuario_creador_id!: string;

  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'usuario_creador_id', referencedColumnName: 'id' })
  usuario_creador!: Usuario;

  @Column({ type: 'uuid', name: 'usuario_actualizador_id', nullable: true })
  usuario_actualizador_id!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'usuario_actualizador_id', referencedColumnName: 'id' })
  usuario_actualizador!: Usuario | null;

  @Column({ type: 'uuid', name: 'usuario_eliminador_id', nullable: true })
  usuario_eliminador_id!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'usuario_eliminador_id', referencedColumnName: 'id' })
  usuario_eliminador!: Usuario | null;
}
