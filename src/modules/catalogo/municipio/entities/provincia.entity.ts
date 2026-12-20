import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DepartamentoMunicipio } from './departamento.entity';

@Entity({ schema: 'catalogo', name: 'provincia' })
export class ProvinciaMunicipio {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'codigo_provincia', type: 'varchar', length: 4 })
  codigo_provincia!: string;

  @Column({ name: 'departamento_id', type: 'uuid' })
  departamento_id!: string;

  @ManyToOne(() => DepartamentoMunicipio, { nullable: false })
  @JoinColumn({ name: 'departamento_id', referencedColumnName: 'id' })
  departamento!: DepartamentoMunicipio;

  @Column({ type: 'varchar', length: 100 })
  nombre!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  estado!: string | null;

  @Column({ name: '_deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
