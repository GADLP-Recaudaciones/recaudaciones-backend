import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedBancos1794920000001 implements MigrationInterface {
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
      INSERT INTO catalogo.banco (
        nombre,
        codigo_bc,
        estado,
        _created_at,
        _updated_at,
        _deleted_at,
        _user_created,
        _user_update,
        _user_delete
      )
      VALUES
        ('BANCO UNION', NULL, 'ACTIVO', now(), NULL, NULL, $1, NULL, NULL),
        ('NN', NULL, 'ACTIVO', now(), NULL, NULL, $1, NULL, NULL)

      ON CONFLICT (nombre) DO UPDATE SET
        estado = 'ACTIVO',
        _deleted_at = NULL,
        _updated_at = now()
      `,
      [usuarioId],
    );
  }

  public down(): Promise<void> {
    throw new Error(
      'Seed de bancos: no se permite revertir automáticamente los datos del catálogo.',
    );
  }
}
