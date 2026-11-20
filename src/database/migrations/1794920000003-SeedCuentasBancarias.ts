import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedCuentasBancarias1794920000003 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Función para recuperar un ID sin utilizar UUID fijos.
    const obtenerId = async (
      sql: string,
      parametros: string[],
      descripcion: string,
    ): Promise<string> => {
      const resultado: unknown = await queryRunner.query(sql, parametros);

      if (!Array.isArray(resultado)) {
        throw new Error(`Resultado inesperado al buscar ${descripcion}`);
      }

      const registros = resultado as { id: string }[];

      if (registros.length !== 1) {
        throw new Error(
          `Se esperaba exactamente un registro para ${descripcion}, encontrados: ${registros.length}`,
        );
      }

      return registros[0].id;
    };

    // 1. Recuperar usuario responsable.
    const usuarioId = await obtenerId(
      `
      SELECT id
      FROM seguridad.usuario
      WHERE username = $1
        AND estado = 'ACTIVO'
        AND deleted_at IS NULL
      `,
      ['missael.apaza'],
      'usuario missael.apaza',
    );

    // 2. Recuperar bancos por nombre.
    const bancoUnionId = await obtenerId(
      `
      SELECT id
      FROM catalogo.banco
      WHERE UPPER(TRIM(nombre)) = 'BANCO UNION'
        AND estado = 'ACTIVO'
        AND _deleted_at IS NULL
      `,
      [],
      'BANCO UNION',
    );

    const bancoNnId = await obtenerId(
      `
      SELECT id
      FROM catalogo.banco
      WHERE UPPER(TRIM(nombre)) = 'NN'
        AND estado = 'ACTIVO'
        AND _deleted_at IS NULL
      `,
      [],
      'banco NN',
    );

    // 3. Recuperar la unidad organizacional responsable de recaudaciones.
    const unidadOrganizacionalId = await obtenerId(
      `
      SELECT id
      FROM seguridad.unidad_organizacional
      WHERE codigo = $1
        AND estado = 'ACTIVO'
        AND _deleted_at IS NULL
      `,
      ['UETCPR'],
      'unidad organizacional UETCPR',
    );

    // 4. Insertar cuentas bancarias.
    await queryRunner.query(
      `
      INSERT INTO catalogo.cuenta_bancaria (
        banco_id,
        unidad_organizacional_id,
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
        unidad_organizacional_id = EXCLUDED.unidad_organizacional_id,
        nombre_cuenta = EXCLUDED.nombre_cuenta,
        tipo = EXCLUDED.tipo,
        estado = 'ACTIVO',
        _deleted_at = NULL,
        _updated_at = now()
      `,
      [bancoUnionId, bancoNnId, unidadOrganizacionalId, usuarioId],
    );
  }

  public down(): Promise<void> {
    throw new Error(
      'Seed de cuentas bancarias: no se permite revertir automáticamente los datos institucionales.',
    );
  }
}
