/**
 * Módulo: Seguridad - Gestión de Usuarios
 * Archivo: unidad-organizacional.entity.ts
 * Descripción:
 * Define la estructura y las relaciones de la entidad UnidadOrganizacional,
 * correspondiente a la tabla unidad_organizacional del esquema seguridad.
 *
 * Desarrollado por: Missael Apaza - Fecha: 16/11/2026
 */

import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Entidad UnidadOrganizacional.
 * Representa las unidades que conforman la estructura organizacional
 * de la institución, permitiendo establecer relaciones jerárquicas
 * entre secretarías, direcciones, unidades y otras dependencias.
 *
 * Una unidad organizacional puede depender de otra unidad organizacional.
 *
 * Desarrollado por: Missael Apaza - Fecha: 16/11/2026
 */

@Entity({ schema: 'seguridad', name: 'unidad_organizacional' })
export class UnidadOrganizacional {
  /*
   * Identificador único de la unidad organizacional.
   * Generado y administrado desde el backend.
   */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /*
   * Identificador de la unidad organizacional superior.
   * Permite establecer la dependencia jerárquica.
   */
  @Column({
    type: 'uuid',
    name: 'unidad_superior_id',
    nullable: true,
  })
  unidad_superior_id!: string | null;

  /*
   * Relación con la unidad organizacional superior.
   */
  @ManyToOne(
    () => UnidadOrganizacional,
    (unidad) => unidad.unidades_dependientes,
    {
      nullable: true,
    },
  )
  @JoinColumn({
    name: 'unidad_superior_id',
    referencedColumnName: 'id',
  })
  unidad_superior!: UnidadOrganizacional | null;

  /*
   * Relación con las unidades organizacionales dependientes.
   */
  @OneToMany(() => UnidadOrganizacional, (unidad) => unidad.unidad_superior)
  unidades_dependientes!: UnidadOrganizacional[];

  /*
   * Código identificador de la unidad organizacional.
   */
  @Column({
    type: 'varchar',
    name: 'codigo',
    length: 30,
    unique: true,
  })
  codigo!: string;

  /*
   * Nombre de la unidad organizacional.
   */
  @Column({
    type: 'varchar',
    name: 'nombre',
    length: 200,
  })
  nombre!: string;

  /*
   * Tipo o nivel de la unidad organizacional.
   * Ejemplo: GOBERNACION, SECRETARIA, DIRECCION, UNIDAD.
   */
  @Column({
    type: 'varchar',
    name: 'tipo',
    length: 30,
  })
  tipo!: string;

  /*
   * Gestión (año) a la que corresponde el registro.
   */
 @Column({
  type: 'smallint',
  name: 'gestion',
  default: () => 'EXTRACT(YEAR FROM now())',
})
gestion!: number;

  /*
   * Estado del registro: ACTIVO / INACTIVO.
   */
  @Column({
    type: 'varchar',
    name: 'estado',
    length: 10,
    default: 'ACTIVO',
  })
  estado!: string;

  /*
   * Fecha y hora de creación.
   * Administrada desde el backend.
   */
  @Column({
    type: 'timestamptz',
    name: '_created_at',
  })
  createdAt!: Date;

  /*
   * Fecha y hora de última actualización.
   * Administrada desde el backend.
   */
  @Column({
    type: 'timestamptz',
    name: '_updated_at',
    nullable: true,
  })
  updatedAt!: Date | null;

  /*
   * Fecha y hora de eliminación lógica.
   */
  @Column({
    type: 'timestamptz',
    name: '_deleted_at',
    nullable: true,
  })
  deletedAt!: Date | null;

  /*
   * Username del usuario creador.
   */
  @Column({
    type: 'varchar',
    name: '_user_created',
    length: 100,
  })
  usuario_creador_id!: string;

  /*
   * Relación con el usuario creador.
   */
  @ManyToOne(() => Usuario, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_created',
    referencedColumnName: 'username',
  })
  usuario_creador!: Usuario;

  /*
   * Username del usuario actualizador.
   */
  @Column({
    type: 'varchar',
    name: '_user_update',
    length: 100,
    nullable: true,
  })
  usuario_actualizador_id!: string | null;

  /*
   * Relación con el usuario actualizador.
   */
  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_update',
    referencedColumnName: 'username',
  })
  usuario_actualizador!: Usuario | null;

  /*
   * Username del usuario que realizó la baja lógica.
   */
  @Column({
    type: 'varchar',
    name: '_user_delete',
    length: 100,
    nullable: true,
  })
  usuario_eliminador_id!: string | null;

  /*
   * Relación con el usuario que realizó la baja lógica.
   */
  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: '_user_delete',
    referencedColumnName: 'username',
  })
  usuario_eliminador!: Usuario | null;

  /*
   * Relación con los usuarios pertenecientes a esta unidad organizacional.
   */
  @OneToMany(() => Usuario, (usuario) => usuario.unidad_organizacional)
  usuarios!: Usuario[];
}