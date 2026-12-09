import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'catalogo', name: 'departamento' })
export class DepartamentoMunicipio {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'codigo_departamento', type: 'varchar', length: 2 })
  codigo_departamento!: string;

  @Column({ type: 'varchar', length: 100 })
  nombre!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  estado!: string | null;

  @Column({ name: '_deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
