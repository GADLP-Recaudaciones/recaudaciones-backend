import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedCuentasBancarias1794920000003 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Usuario responsable de crear los registros.
    // Debe existir previamente en seguridad.usuario.
    const usuarioId = '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee';

    // Identificadores de bancos y dependencias existentes.
    const bancoUnionId = 'def56c10-a177-4905-b402-ad782066d9a3';
    const bancoNnId = 'af6d0e0a-de43-45b3-9960-f66e7a256a22';

    const dependenciaSedesId = 'ca273a01-69c6-494f-a2f4-3bb5fde8ce70';

    // Insertar las cuentas bancarias.
    await queryRunner.query(
      `
      INSERT INTO catalogo.cuenta_bancaria (
        banco_id,
        dependencia_id,
        nro_cuenta,
        nombre_cuenta,
        tipo,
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
          $1, NULL,
          '1-4707200',
          'CUENTA BANCARIA 1',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, NULL,
          '1-4707284',
          'CUENTA BANCARIA 2',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, NULL,
          '1-4707242',
          'CUENTA BANCARIA 3',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, NULL,
          '1-4707193',
          'CUENTA BANCARIA 4',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, NULL,
          '4030003706',
          'CUENTA BANCARIA 5',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, NULL,
          '1-4707250',
          'CUENTA BANCARIA 6',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $2, NULL,
          'S/C',
          'CUENTA SIN NUMERO DE CUENTA',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        ),
        (
          $1, $3,
          '1-4696396',
          'CUENTA BANCARIA SEDES',
          'CORRIENTE',
          'ACTIVO',
          now(), now(), NULL, $4, NULL, NULL
        )

      ON CONFLICT (banco_id, nro_cuenta) DO UPDATE SET
        dependencia_id = EXCLUDED.dependencia_id,
        nombre_cuenta = EXCLUDED.nombre_cuenta,
        tipo = EXCLUDED.tipo,
        estado = 'ACTIVO',
        _deleted_at = NULL,
        _updated_at = now()
      `,
      [bancoUnionId, bancoNnId, dependenciaSedesId, usuarioId],
    );
  }

  public down(): Promise<void> {
    throw new Error(
      'Seed de cuentas bancarias: no se permite revertir automáticamente los datos institucionales.',
    );
  }
}
