import { MigrationInterface, QueryRunner } from 'typeorm';

/** Asegura la estructura geográfica y los permisos del CRUD de municipios. */
export class CatalogoMunicipios1795500000011 implements MigrationInterface {
  name = 'CatalogoMunicipios1795500000011';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE SCHEMA IF NOT EXISTS catalogo');
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS catalogo.departamento (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        codigo_departamento varchar(2) NOT NULL UNIQUE,
        nombre varchar(100) NOT NULL,
        estado varchar(20),
        _created_at timestamptz DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid,
        _user_update uuid,
        _user_delete uuid
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS catalogo.provincia (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        codigo_provincia varchar(4) NOT NULL UNIQUE,
        departamento_id uuid NOT NULL REFERENCES catalogo.departamento(id),
        nombre varchar(100) NOT NULL,
        estado varchar(20),
        _created_at timestamptz DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid,
        _user_update uuid,
        _user_delete uuid
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS catalogo.municipio (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        codigo_municipio varchar(6) NOT NULL UNIQUE,
        provincia_id uuid NOT NULL REFERENCES catalogo.provincia(id),
        nombre varchar(150) NOT NULL,
        estado varchar(20),
        coordenadas jsonb,
        _created_at timestamptz DEFAULT now(),
        _updated_at timestamptz,
        _deleted_at timestamptz,
        _user_created uuid,
        _user_update uuid,
        _user_delete uuid
      )
    `);

    const actores = (await queryRunner.query(`
      SELECT id FROM seguridad.usuario
      WHERE username = 'alvaro.choque' AND estado = 'ACTIVO' AND _deleted_at IS NULL
    `)) as { id: string }[];
    if (actores.length !== 1) {
      throw new Error('No se encontró el usuario activo de auditoría para habilitar municipios.');
    }
    const actorId = actores[0].id;

    await queryRunner.query(
      `INSERT INTO seguridad.permiso (
         modulo_id, codigo, descripcion, estado,
         _created_at, _updated_at, _deleted_at, _user_created
       )
       SELECT modulo.id, permiso.codigo, permiso.descripcion, 'ACTIVO', now(), now(), NULL, $1
       FROM seguridad.modulo modulo
       CROSS JOIN (VALUES
         ('MUNICIPIO_VER', 'Consultar municipios.'),
         ('MUNICIPIO_GESTIONAR', 'Crear, editar, activar e inactivar municipios.')
       ) AS permiso(codigo, descripcion)
       WHERE modulo.codigo = 'CATALOGOS' AND modulo._deleted_at IS NULL
       ON CONFLICT (codigo) DO UPDATE SET
         modulo_id = EXCLUDED.modulo_id,
         descripcion = EXCLUDED.descripcion,
         estado = 'ACTIVO',
         _deleted_at = NULL,
         _updated_at = now(),
         _user_update = EXCLUDED._user_created`,
      [actorId],
    );

    await queryRunner.query(
      `INSERT INTO seguridad.rol_modulo_permiso (
         rol_id, modulo_id, permiso_id, estado,
         created_at, updated_at, deleted_at, user_created
       )
       SELECT rol.id, modulo.id, permiso.id, 'ACTIVO', now(), now(), NULL, $1
       FROM seguridad.rol rol
       CROSS JOIN seguridad.modulo modulo
       INNER JOIN seguridad.permiso permiso
         ON permiso.modulo_id = modulo.id
        AND permiso.codigo IN ('MUNICIPIO_VER', 'MUNICIPIO_GESTIONAR')
        AND permiso._deleted_at IS NULL
       WHERE rol.codigo = 'ADMINISTRADOR'
         AND rol._deleted_at IS NULL
         AND modulo.codigo = 'CATALOGOS'
         AND modulo._deleted_at IS NULL
       ON CONFLICT (rol_id, modulo_id, permiso_id) DO UPDATE SET
         estado = 'ACTIVO', deleted_at = NULL, updated_at = now(),
         user_update = EXCLUDED.user_created, user_deleted = NULL`,
      [actorId],
    );
  }

  down(): Promise<void> {
    return Promise.reject(
      new Error('El catálogo geográfico y sus asignaciones no se revierten automáticamente.'),
    );
  }
}
