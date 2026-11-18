import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedArancelGeneral1794920000004 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM seguridad.usuario
          WHERE username = 'alvaro.choque'
            AND estado = 'ACTIVO'
            AND deleted_at IS NULL
        ) THEN
          RAISE EXCEPTION
            'No existe un usuario activo alvaro.choque para auditar SeedArancelGeneral.';
        END IF;

        IF NOT EXISTS (
          SELECT 1
          FROM catalogo.dependencia
          WHERE codigo = 'SEDES'
            AND estado = 'ACTIVO'
            AND _deleted_at IS NULL
        ) THEN
          RAISE EXCEPTION
            'Falta la dependencia activa SEDES; ejecuta SeedDependencias primero.';
        END IF;

        IF EXISTS (
          SELECT 1
          FROM (
            VALUES
              ('BANCO UNION', '1-4707200'),
              ('BANCO UNION', '1-4707284'),
              ('BANCO UNION', '1-4707242'),
              ('BANCO UNION', '1-4707193'),
              ('BANCO UNION', '4030003706'),
              ('BANCO UNION', '1-4707250'),
              ('NN', 'S/C'),
              ('BANCO UNION', '1-4696396')
          ) AS requerida(banco_nombre, nro_cuenta)
          LEFT JOIN catalogo.banco banco
            ON UPPER(TRIM(banco.nombre)) = requerida.banco_nombre
           AND banco.estado = 'ACTIVO'
           AND banco._deleted_at IS NULL
          LEFT JOIN catalogo.cuenta_bancaria cuenta
            ON cuenta.banco_id = banco.id
           AND cuenta.nro_cuenta = requerida.nro_cuenta
           AND cuenta.estado = 'ACTIVO'
           AND cuenta._deleted_at IS NULL
          WHERE cuenta.id IS NULL
        ) THEN
          RAISE EXCEPTION
            'Faltan bancos o cuentas activas requeridas; ejecuta SeedBancos y SeedCuentasBancarias primero.';
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      INSERT INTO arancel.arancel_general (
        dependencia_id,
        cuenta_destino_id,
        nro_arancel_gral,
        descripcion,
        estado,
        _created_at,
        _updated_at,
        _deleted_at,
        _user_created
      )
      SELECT
        dependencia.id,
        cuentas.id,
        seed.nro_arancel_gral,
        seed.descripcion,
        'ACTIVO',
        now(),
        now(),
        NULL,
        actor.id
      FROM (
        VALUES
          ('00000300', 'PERSONALIDADES JURIDICAS', 1),
          ('00000700', 'NOTARIA DE GOBIERNO', 1),
          ('11000100', 'DIR. DE DESARROLLO PRODUCTIVO', 1),
          ('11000300', 'DIRECCION DE TURISMO Y CULTURAS', 1),
          ('13000300', 'SERVICIO DEPTAL DE DEPORTES', 2),
          ('13000310', 'COLISEO CERRADO JULIO BORELLI', 2),
          ('13000320', 'COLISEO CERRADO VILLA VICTORIA', 2),
          ('13000340', 'CLINICA DEL DEPORTE', 2),
          ('13000350', 'PISCINA OLIMPICA', 2),
          ('13000370', 'VELODROMO ALTO IRPAVI', 2),
          ('14000100', 'DIREC. DEP. ADMIN. FINAN.', 1),
          ('14000200', 'UNIDAD LICITACIONES', 1),
          ('14000400', 'RECURSOS HUMANOS', 1),
          ('21000130', 'CENTRO EPIDEMIOLOGICO DEPTAL', 4),
          ('24010000', 'P.D.L.A.', 1),
          ('40000000', 'SERVICIO DEPTAL DE SALUD LA PAZ', 4),
          ('40000001', 'SERVICIO DEPTAL DE SALUD EL ALTO', 4),
          ('41000010', 'SERVICIO DEPTAL DE EDUCACION', 5),
          ('42000020', 'IRI', 6),
          ('42000030', 'IDAI', 6),
          ('42000040', 'IEB', 6),
          ('13000360', 'DEVOLUCION DE LA CUENTA DE SEDEDE', 2),
          ('40000011', 'DEVOLUCIONES Y REVERCIONES SALUD', 4),
          ('80000100', 'DEVOLUCIONES Y REVERCIONES PREFECTURA LP', 7),
          ('80000200', 'DEVOLUCIONES Y REVERCIONES PREFEC. LP C.U.P.', 8),
          ('00000400', 'SECRETARÍA DPTAL. ASUNTOS JURÍDICOS', 1),
          ('00000500', 'GACETA OFICIAL', 1),
          ('00000600', 'CONTROL DE PEAJES Y RODAJE', 1),
          ('12000100', 'DIRECCION DE TRANSPORTE', 1),
          ('43000000', 'SERVICIO DEPARTAMENTAL AGROPECUARIO', 1),
          ('00000800', 'SECRETARÍA DEPARTAMENTAL DE DERECHOS DE LA MADRE TIERRA', 1),
          ('14000700', 'VENTANILLA UNICA DE TRAMITES', 1),
          ('42000000', 'SEDEGES-LA PAZ', 6),
          ('42000001', 'SEDEGES-EL ALTO', 6),
          ('21000100', 'INST. NAL. DE MEDICINA NUCLEAR', 3)
      ) AS seed(nro_arancel_gral, descripcion, id_cuenta_antigua)

      JOIN (
        VALUES
          (1, 'BANCO UNION', '1-4707200'),
          (2, 'BANCO UNION', '1-4707284'),
          (3, 'BANCO UNION', '1-4707242'),
          (4, 'BANCO UNION', '1-4707193'),
          (5, 'BANCO UNION', '4030003706'),
          (6, 'BANCO UNION', '1-4707250'),
          (7, 'NN', 'S/C'),
          (8, 'BANCO UNION', '1-4696396')
      ) AS mapa_cuentas(id_cuenta_antigua, banco_nombre, nro_cuenta)
        ON mapa_cuentas.id_cuenta_antigua = seed.id_cuenta_antigua

      JOIN catalogo.banco banco
        ON banco.nombre = mapa_cuentas.banco_nombre
       AND banco.estado = 'ACTIVO'
       AND banco._deleted_at IS NULL

      JOIN catalogo.cuenta_bancaria cuentas
        ON cuentas.banco_id = banco.id
        AND cuentas.nro_cuenta = mapa_cuentas.nro_cuenta
        AND cuentas.estado = 'ACTIVO'
        AND cuentas._deleted_at IS NULL

      CROSS JOIN (
        SELECT id
        FROM catalogo.dependencia
        WHERE codigo = 'SEDES'
          AND estado = 'ACTIVO'
          AND _deleted_at IS NULL
      ) AS dependencia

      CROSS JOIN (
        SELECT id
        FROM seguridad.usuario
        WHERE username = 'alvaro.choque'
          AND estado = 'ACTIVO'
          AND deleted_at IS NULL
      ) AS actor

      ON CONFLICT (nro_arancel_gral) DO UPDATE SET
        dependencia_id = EXCLUDED.dependencia_id,
        cuenta_destino_id = EXCLUDED.cuenta_destino_id,
        descripcion = EXCLUDED.descripcion,
        estado = 'ACTIVO',
        _updated_at = now(),
        _deleted_at = NULL,
        _user_update = EXCLUDED._user_created
    `);
  }

  public down(): Promise<void> {
    throw new Error(
      'SeedArancelGeneral contiene datos de aranceles; no se revierte automáticamente.',
    );
  }
}
