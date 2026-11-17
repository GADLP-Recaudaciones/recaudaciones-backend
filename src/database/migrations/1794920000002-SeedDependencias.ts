import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedDependencias1794920000002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Usuario responsable de crear los registros.
    // Debe existir previamente en seguridad.usuario.
    const usuarioId = '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee';

    await queryRunner.query(
      `
      INSERT INTO catalogo.dependencia (
        codigo,
        nombre,
        abreviacion,
        es_unidad_desconcentrada,
        estado,
        _created_at,
        _updated_at,
        _deleted_at,
        _user_created,
        _user_update,
        _user_delete
      )
      VALUES
        (
          'SEDES',
          'SERVICIO DEPARTAMENTAL DE SALUD',
          'SEDES',
          true,
          'ACTIVO',
          now(),
          NULL,
          NULL,
          $1,
          NULL,
          NULL
        ),
        (
          'SEDEGES',
          'SERVICIO DEPARTAMENTAL DE GESTIÓN SOCIAL',
          'SEDEGES',
          true,
          'ACTIVO',
          now(),
          NULL,
          NULL,
          $1,
          NULL,
          NULL
        )

      ON CONFLICT (codigo) DO UPDATE SET
        nombre = EXCLUDED.nombre,
        abreviacion = EXCLUDED.abreviacion,
        es_unidad_desconcentrada = EXCLUDED.es_unidad_desconcentrada,
        estado = 'ACTIVO',
        _deleted_at = NULL,
        _updated_at = now()
      `,
      [usuarioId],
    );
  }

  public down(): Promise<void> {
    throw new Error(
      'Seed de dependencias: no se permite revertir automáticamente los datos del catálogo.',
    );
  }
}
