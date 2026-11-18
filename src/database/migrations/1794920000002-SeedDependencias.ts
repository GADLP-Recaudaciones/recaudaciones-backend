import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedDependencias1794920000002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Usuario responsable de crear los registros.
    // Debe existir previamente en seguridad.usuario.
    const resultado: unknown = await queryRunner.query(
      `
  SELECT id
  FROM seguridad.usuario
  WHERE username = $1
    AND estado = 'ACTIVO'
    AND deleted_at IS NULL
  `,
      ['missael.apaza'],
    );

    if (!Array.isArray(resultado)) {
      throw new Error('Resultado inesperado al buscar el usuario');
    }

    const usuarios = resultado as { id: string }[];

    if (usuarios.length !== 1) {
      throw new Error(
        'No se encontró exactamente un usuario activo y no eliminado con username missael.apaza',
      );
    }

    const usuarioId = usuarios[0].id;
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
