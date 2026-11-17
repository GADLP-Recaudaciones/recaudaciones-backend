import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedBancos1794920000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Usuario responsable de crear los registros.
    // Debe existir previamente en seguridad.usuario.
    const usuarioId = '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee';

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
        ('UNION', NULL, 'ACTIVO', now(), NULL, NULL, $1, NULL, NULL),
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
