import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedArancelData1794846000011 implements MigrationInterface {
  name = 'SeedArancelData1794846000011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log('[SeedArancel] Iniciando migración...');

    // -----------------------------------------------------------------
    // 0) Usuario sistema
    // -----------------------------------------------------------------
    const users: Array<{ id: string }> = await queryRunner.query(`
      SELECT id FROM seguridad.usuario
      WHERE estado = 'ACTIVO'
      ORDER BY created_at ASC
      LIMIT 1
    `);
    if (!users.length) {
      throw new Error(
        'No existe ningún usuario ACTIVO en seguridad.usuario. ' +
          'Ejecuta primero SeedSecurityData.',
      );
    }
    const userId = users[0].id;
    console.log(`[SeedArancel] Usuario sistema: ${userId}`);

    // -----------------------------------------------------------------
    // 1) Dependencia base
    // -----------------------------------------------------------------
    await queryRunner.query(
      `
      INSERT INTO catalogo.dependencia
        (codigo, nombre, abreviacion, es_unidad_desconcentrada, estado, _user_created)
      VALUES ($1, $2, $3, $4, 'ACTIVO', $5)
      ON CONFLICT (codigo) DO NOTHING
      `,
      [
        'DR-GADLP',
        'Dirección de Recaudaciones - GAD La Paz',
        'DR',
        false,
        userId,
      ],
    );
    const depRows: Array<{ id: string }> = await queryRunner.query(
      `SELECT id FROM catalogo.dependencia WHERE codigo = $1`,
      ['DR-GADLP'],
    );
    const dependenciaId = depRows[0].id;
    console.log(`[SeedArancel] Dependencia: ${dependenciaId}`);

    // -----------------------------------------------------------------
    // 2) Requisitos catálogo (5)
    // -----------------------------------------------------------------
    const requisitosSeed: Array<[string, string]> = [
      ['REQ-CI', 'Cédula de identidad vigente'],
      ['REQ-FORM', 'Formulario de solicitud firmado'],
      ['REQ-BOLETA', 'Boleta de pago de la última gestión'],
      ['REQ-PODER', 'Poder notariado del representante legal'],
      ['REQ-NIT', 'NIT de la persona jurídica'],
    ];
    for (const [codigo, descripcion] of requisitosSeed) {
      await queryRunner.query(
        `
        INSERT INTO catalogo.requisito (codigo, descripcion, estado, _user_created)
        VALUES ($1, $2, 'ACTIVO', $3)
        ON CONFLICT (codigo) DO NOTHING
        `,
        [codigo, descripcion, userId],
      );
    }
    console.log('[SeedArancel] Requisitos catálogo OK');

    // -----------------------------------------------------------------
    // 3) Tipos de trámite (5)
    // -----------------------------------------------------------------
    const tiposSeed: Array<[string, string, string]> = [
      ['TT-LIC-FUN', 'Licencia de Funcionamiento', 'LICENCIA'],
      ['TT-PAT-MUN', 'Patente Municipal', 'PATENTE'],
      ['TT-CER-NUM', 'Certificado de Numeración', 'CERTIFICADO'],
      ['TT-PER-IMP', 'Permiso de Publicidad', 'PERMISO'],
      ['TT-REG-COM', 'Registro de Comercio', 'REGISTRO'],
    ];
    for (const [codigo, nombre, tipoVut] of tiposSeed) {
      await queryRunner.query(
        `
        INSERT INTO arancel.tipo_tramite_catalogo
          (codigo, nombre, descripcion, tipo_vut,
           dependencia_ejecutora_id, requiere_hoja_ruta,
           requiere_derivacion, estado, _user_created)
        VALUES ($1, $2, $3, $4, $5, true, false, 'ACTIVO', $6)
        ON CONFLICT (codigo) DO NOTHING
        `,
        [codigo, nombre, `Trámite ${nombre}`, tipoVut, dependenciaId, userId],
      );
    }
    console.log('[SeedArancel] Tipos trámite OK');

    // -----------------------------------------------------------------
    // 4) Arancel general (5)
    // -----------------------------------------------------------------
    const generalesSeed: Array<[string, string]> = [
      ['AG-001', 'Arancel general de licencias'],
      ['AG-002', 'Arancel general de patentes'],
      ['AG-003', 'Arancel general de certificados'],
      ['AG-004', 'Arancel general de permisos'],
      ['AG-005', 'Arancel general de registros'],
    ];
    for (const [nro, descripcion] of generalesSeed) {
      await queryRunner.query(
        `
        INSERT INTO arancel.arancel_general
          (dependencia_id, cuenta_destino_id, nro_arancel_gral,
           descripcion, estado, _user_created)
        VALUES ($1, NULL, $2, $3, 'ACTIVO', $4)
        ON CONFLICT (nro_arancel_gral) DO NOTHING
        `,
        [dependenciaId, nro, descripcion, userId],
      );
    }
    console.log('[SeedArancel] Arancel general OK');

    // -----------------------------------------------------------------
    // 5) Arancel detalle (5)
    // -----------------------------------------------------------------
    const detallesSeed: Array<[string, string, boolean, string]> = [
      ['AD-001', 'Emisión de licencia de funcionamiento', false, 'MONTO_FIJO'],
      ['AD-002', 'Emisión de patente municipal', true, 'PORCENTAJE'],
      ['AD-003', 'Emisión de certificado de numeración', false, 'MONTO_FIJO'],
      ['AD-004', 'Emisión de permiso de publicidad', true, 'PORCENTAJE'],
      ['AD-005', 'Emisión de registro de comercio', false, 'MONTO_FIJO'],
    ];
    for (let i = 0; i < detallesSeed.length; i++) {
      const [nroDet, descripcion, montoVariable, unidad] = detallesSeed[i];
      await queryRunner.query(
        `
        INSERT INTO arancel.arancel_detalle
          (arancel_general_id, tipo_tramite_id, nro_arancel_det,
           descripcion, monto_variable, unidad_calculo,
           estado, _user_created)
        SELECT ag.id, tt.id, $1, $2, $3, $4, 'ACTIVO', $5
        FROM arancel.arancel_general ag
        JOIN arancel.tipo_tramite_catalogo tt ON tt.codigo = $6
        WHERE ag.nro_arancel_gral = $7
        ON CONFLICT (nro_arancel_det) DO NOTHING
        `,
        [
          nroDet,
          descripcion,
          montoVariable,
          unidad,
          userId,
          tiposSeed[i][0],
          generalesSeed[i][0],
        ],
      );
    }
    console.log('[SeedArancel] Arancel detalle OK');

    // -----------------------------------------------------------------
    // 6) Tarifa (5)
    // -----------------------------------------------------------------
    const tarifasSeed: Array<[number, string]> = [
      [150.0, 'Resolución Municipal N° 001/2026'],
      [250.0, 'Resolución Municipal N° 002/2026'],
      [80.0, 'Resolución Municipal N° 003/2026'],
      [320.0, 'Resolución Municipal N° 004/2026'],
      [200.0, 'Resolución Municipal N° 005/2026'],
    ];
    for (let i = 0; i < tarifasSeed.length; i++) {
      const [monto, ref] = tarifasSeed[i];
      const nroDet = detallesSeed[i][0];
      const existe: Array<{ id: string }> = await queryRunner.query(
        `
        SELECT t.id FROM arancel.tarifa t
        JOIN arancel.arancel_detalle ad ON ad.id = t.id_arancel_det
        WHERE ad.nro_arancel_det = $1 AND t.vigente_desde = '2026-01-01'
        `,
        [nroDet],
      );
      if (!existe.length) {
        await queryRunner.query(
          `
          INSERT INTO arancel.tarifa
            (id_arancel_det, vigente_desde, vigente_hasta, monto,
             referencia_aprobacion, estado, _user_created)
          SELECT ad.id, '2026-01-01', NULL, $1, $2, 'ACTIVO', $3
          FROM arancel.arancel_detalle ad
          WHERE ad.nro_arancel_det = $4
          `,
          [monto, ref, userId, nroDet],
        );
      }
    }
    console.log('[SeedArancel] Tarifas OK');

    // -----------------------------------------------------------------
    // 7) Rangos (5)
    // -----------------------------------------------------------------
    const rangosSeed: Array<[number, number | null, number, number, number]> = [
      [0, 1000, 50, 0.5, 0],
      [1000.01, 5000, 50, 0.7, 1000],
      [0, 500, 20, 0.3, 0],
      [500.01, 2000, 20, 0.5, 500],
      [0, null, 30, 0.4, 0],
    ];
    for (let i = 0; i < rangosSeed.length; i++) {
      const [desde, hasta, baseFija, porcentaje, excedente] = rangosSeed[i];
      const nroDet = detallesSeed[i][0];
      const existe: Array<{ id: string }> = await queryRunner.query(
        `
        SELECT ar.id FROM arancel.arancel_rango ar
        JOIN arancel.tarifa t ON t.id = ar.tarifa_id
        JOIN arancel.arancel_detalle ad ON ad.id = t.id_arancel_det
        WHERE ad.nro_arancel_det = $1 AND ar.desde = $2
        `,
        [nroDet, desde],
      );
      if (!existe.length) {
        await queryRunner.query(
          `
          INSERT INTO arancel.arancel_rango
            (tarifa_id, desde, hasta, base_fija, porcentaje,
             excedente, estado, _user_created)
          SELECT t.id, $1, $2, $3, $4, $5, 'ACTIVO', $6
          FROM arancel.tarifa t
          JOIN arancel.arancel_detalle ad ON ad.id = t.id_arancel_det
          WHERE ad.nro_arancel_det = $7 AND t.vigente_desde = '2026-01-01'
          `,
          [desde, hasta, baseFija, porcentaje, excedente, userId, nroDet],
        );
      }
    }
    console.log('[SeedArancel] Rangos OK');

    // -----------------------------------------------------------------
    // 8) Requisitos por tipo de trámite (5)
    // -----------------------------------------------------------------
    for (let i = 0; i < 5; i++) {
      await queryRunner.query(
        `
        INSERT INTO arancel.requisito
          (tipo_tramite_id, requisito_catalogo_id, obligatorio,
           orden, estado, _user_created)
        SELECT tt.id, rc.id, $1, $2, 'ACTIVO', $3
        FROM arancel.tipo_tramite_catalogo tt, catalogo.requisito rc
        WHERE tt.codigo = $4 AND rc.codigo = $5
        ON CONFLICT (tipo_tramite_id, requisito_catalogo_id) DO NOTHING
        `,
        [i < 3, i + 1, userId, tiposSeed[i][0], requisitosSeed[i][0]],
      );
    }
    console.log('[SeedArancel] Requisitos por trámite OK');

    console.log('[SeedArancel] Migración completada ✅');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM arancel.requisito
      WHERE tipo_tramite_id IN (
        SELECT id FROM arancel.tipo_tramite_catalogo
        WHERE codigo IN ('TT-LIC-FUN','TT-PAT-MUN','TT-CER-NUM','TT-PER-IMP','TT-REG-COM')
      )
    `);
    await queryRunner.query(`
      DELETE FROM arancel.arancel_rango
      WHERE tarifa_id IN (
        SELECT t.id FROM arancel.tarifa t
        JOIN arancel.arancel_detalle ad ON ad.id = t.id_arancel_det
        WHERE ad.nro_arancel_det IN ('AD-001','AD-002','AD-003','AD-004','AD-005')
      )
    `);
    await queryRunner.query(`
      DELETE FROM arancel.tarifa
      WHERE id_arancel_det IN (
        SELECT id FROM arancel.arancel_detalle
        WHERE nro_arancel_det IN ('AD-001','AD-002','AD-003','AD-004','AD-005')
      )
    `);
    await queryRunner.query(`
      DELETE FROM arancel.arancel_detalle
      WHERE nro_arancel_det IN ('AD-001','AD-002','AD-003','AD-004','AD-005')
    `);
    await queryRunner.query(`
      DELETE FROM arancel.arancel_general
      WHERE nro_arancel_gral IN ('AG-001','AG-002','AG-003','AG-004','AG-005')
    `);
    await queryRunner.query(`
      DELETE FROM arancel.tipo_tramite_catalogo
      WHERE codigo IN ('TT-LIC-FUN','TT-PAT-MUN','TT-CER-NUM','TT-PER-IMP','TT-REG-COM')
    `);
    await queryRunner.query(`
      DELETE FROM catalogo.requisito
      WHERE codigo IN ('REQ-CI','REQ-FORM','REQ-BOLETA','REQ-PODER','REQ-NIT')
    `);
    await queryRunner.query(`
      DELETE FROM catalogo.dependencia WHERE codigo = 'DR-GADLP'
    `);
  }
}
