import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedArancelGeneral1794578768882 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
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
        'ca273a01-69c6-494f-a2f4-3bb5fde8ce70'::uuid,
        cuentas.cuenta_destino_id,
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
          ('40000100', 'SERVICIO DEPTAL DE SALUD EL ALTO', 4),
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
          (1, '24422a10-13e5-4ae2-a0e4-66f7f62efabb'::uuid),
          (2, '0535f2bd-e21a-4d18-b0fe-56c5640ca119'::uuid),
          (3, 'b50b284f-cf60-4e01-8553-3b8c8d63ee0e'::uuid),
          (4, 'c1b94c5d-2196-4b26-8663-6d17ab70e565'::uuid),
          (5, '3093e497-c000-423c-8c91-b68a83def6c5'::uuid),
          (6, '8e083fd6-13b7-487a-80ba-8cace99e7774'::uuid),
          (7, '3fb188b0-50b9-45b1-be91-abdebb956f45'::uuid),
          (8, 'b7b916e9-e2da-4c0c-ba38-629685ad9ec6'::uuid)
      ) AS cuentas(id_cuenta_antigua, cuenta_destino_id)
        ON cuentas.id_cuenta_antigua = seed.id_cuenta_antigua
      CROSS JOIN (
        SELECT id
        FROM seguridad.usuario
        WHERE username = 'alvaro.choque'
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
