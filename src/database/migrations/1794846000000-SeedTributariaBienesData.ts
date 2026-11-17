import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migración: SeedTributariaBienesData
 * Archivo: src/database/migrations/1794846000000-SeedTributariaBienesData.ts
 *
 * Objetivo:
 *   Sembrar datos genéricos en tributaria.inmueble y tributaria.mueble,
 *   creando previamente (si no existen) los tipos y subtipos de trámite
 *   tributario necesarios.
 *
 * Idempotente: usa INSERT ... ON CONFLICT DO NOTHING.
 */
export class SeedTributariaBienesData1794846000000
  implements MigrationInterface
{
  name = 'SeedTributariaBienesData1794846000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log('[SeedTributariaBienes] Iniciando migración...');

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
    console.log(`[SeedTributariaBienes] Usuario sistema: ${userId}`);

    // -----------------------------------------------------------------
    // 1) Tipos de trámite tributario (2 genéricos)
    // -----------------------------------------------------------------
    const tiposSeed: Array<[string, string, boolean, string]> = [
      ['TIPO-GEN-1', 'Tipo Genérico 1', false, 'Tipo genérico de prueba 1'],
      ['TIPO-GEN-2', 'Tipo Genérico 2', true, 'Tipo genérico de prueba 2'],
    ];
    for (const [codigo, nombre, ocurrencia, descripcion] of tiposSeed) {
      await queryRunner.query(
        `
        INSERT INTO tributaria.tipo_tramite_tributario
          (codigo, nombre, ocurrencia, descripcion, estado, _user_created)
        VALUES ($1, $2, $3, $4, 'ACTIVO', $5)
        ON CONFLICT (codigo) DO NOTHING
        `,
        [codigo, nombre, ocurrencia, descripcion, userId],
      );
    }
    console.log('[SeedTributariaBienes] Tipos trámite tributario OK');

    // Recuperar IDs de los tipos (los 2 genéricos)
    const tiposRows: Array<{ id: string; codigo: string }> =
      await queryRunner.query(
        `
        SELECT id, codigo FROM tributaria.tipo_tramite_tributario
        WHERE codigo IN ('TIPO-GEN-1', 'TIPO-GEN-2')
        ORDER BY codigo
        `,
      );
    const tipoGen1 = tiposRows.find((t) => t.codigo === 'TIPO-GEN-1')!;
    const tipoGen2 = tiposRows.find((t) => t.codigo === 'TIPO-GEN-2')!;

    // -----------------------------------------------------------------
    // 2) Subtipos de trámite (5 genéricos)
    // -----------------------------------------------------------------
    const subtiposSeed: Array<[string, string, string]> = [
      // [tipoCodigo, codigo, nombre]
      ['TIPO-GEN-1', 'SUB-GEN-1', 'Subtipo Genérico 1'],
      ['TIPO-GEN-1', 'SUB-GEN-2', 'Subtipo Genérico 2'],
      ['TIPO-GEN-1', 'SUB-GEN-3', 'Subtipo Genérico 3'],
      ['TIPO-GEN-2', 'SUB-GEN-4', 'Subtipo Genérico 4'],
      ['TIPO-GEN-2', 'SUB-GEN-5', 'Subtipo Genérico 5'],
    ];
    for (const [tipoCodigo, codigo, nombre] of subtiposSeed) {
      const tipoId = tipoCodigo === 'TIPO-GEN-1' ? tipoGen1.id : tipoGen2.id;
      await queryRunner.query(
        `
        INSERT INTO tributaria.subtipo_tramite
          (tipo_tramite_id, codigo, nombre, estado, _user_created)
        VALUES ($1, $2, $3, 'ACTIVO', $4)
        ON CONFLICT (tipo_tramite_id, codigo) DO NOTHING
        `,
        [tipoId, codigo, nombre, userId],
      );
    }
    console.log('[SeedTributariaBienes] Subtipos trámite OK');

    // Recuperar IDs de los subtipos
    const subtiposRows: Array<{ id: string; codigo: string }> =
      await queryRunner.query(
        `
        SELECT id, codigo FROM tributaria.subtipo_tramite
        WHERE codigo IN ('SUB-GEN-1','SUB-GEN-2','SUB-GEN-3','SUB-GEN-4','SUB-GEN-5')
        ORDER BY codigo
        `,
      );
    const subMap = new Map(subtiposRows.map((s) => [s.codigo, s.id]));

    // -----------------------------------------------------------------
    // 3) Inmuebles (5 genéricos)
    // -----------------------------------------------------------------
    const inmueblesSeed: Array<{
      subtipoCodigo: string;
      codigo_catastral: string;
      folio_real: string;
      direccion: string;
      localidad: string;
      urbano_rural: string;
      superficie_total: number;
      tipo_vivienda: string;
      valor_catastral: number;
      gestion: number;
    }> = [
      {
        subtipoCodigo: 'SUB-GEN-1',
        codigo_catastral: 'CAT-INM-001',
        folio_real: 'FR-INM-001',
        direccion: 'Inmueble Genérico 1',
        localidad: 'Localidad 1',
        urbano_rural: 'URBANO',
        superficie_total: 100.0,
        tipo_vivienda: 'CASA',
        valor_catastral: 50000.0,
        gestion: 2026,
      },
      {
        subtipoCodigo: 'SUB-GEN-2',
        codigo_catastral: 'CAT-INM-002',
        folio_real: 'FR-INM-002',
        direccion: 'Inmueble Genérico 2',
        localidad: 'Localidad 2',
        urbano_rural: 'URBANO',
        superficie_total: 200.0,
        tipo_vivienda: 'DEPARTAMENTO',
        valor_catastral: 80000.0,
        gestion: 2026,
      },
      {
        subtipoCodigo: 'SUB-GEN-3',
        codigo_catastral: 'CAT-INM-003',
        folio_real: 'FR-INM-003',
        direccion: 'Inmueble Genérico 3',
        localidad: 'Localidad 3',
        urbano_rural: 'RURAL',
        superficie_total: 500.0,
        tipo_vivienda: 'TERRENO',
        valor_catastral: 30000.0,
        gestion: 2026,
      },
      {
        subtipoCodigo: 'SUB-GEN-4',
        codigo_catastral: 'CAT-INM-004',
        folio_real: 'FR-INM-004',
        direccion: 'Inmueble Genérico 4',
        localidad: 'Localidad 4',
        urbano_rural: 'URBANO',
        superficie_total: 150.0,
        tipo_vivienda: 'CASA',
        valor_catastral: 60000.0,
        gestion: 2026,
      },
      {
        subtipoCodigo: 'SUB-GEN-5',
        codigo_catastral: 'CAT-INM-005',
        folio_real: 'FR-INM-005',
        direccion: 'Inmueble Genérico 5',
        localidad: 'Localidad 5',
        urbano_rural: 'RURAL',
        superficie_total: 1000.0,
        tipo_vivienda: 'TERRENO',
        valor_catastral: 20000.0,
        gestion: 2026,
      },
    ];

    for (const inm of inmueblesSeed) {
      const subtipoId = subMap.get(inm.subtipoCodigo);
      if (!subtipoId) {
        console.warn(
          `[SeedTributariaBienes] Subtipo no encontrado: ${inm.subtipoCodigo}, saltando inmueble ${inm.codigo_catastral}`,
        );
        continue;
      }
      // Verificar si ya existe (por codigo_catastral)
      const existe: Array<{ id: string }> = await queryRunner.query(
        `SELECT id FROM tributaria.inmueble WHERE codigo_catastral = $1`,
        [inm.codigo_catastral],
      );
      if (existe.length) {
        console.log(
          `[SeedTributariaBienes] Inmueble ya existe: ${inm.codigo_catastral}`,
        );
        continue;
      }
      await queryRunner.query(
        `
        INSERT INTO tributaria.inmueble
          (subtipo_tramite_id, codigo_catastral, folio_real, direccion,
           localidad, urbano_rural, superficie_total, tipo_vivienda,
           valor_catastral, gestion, estado, _user_created)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'ACTIVO', $11)
        `,
        [
          subtipoId,
          inm.codigo_catastral,
          inm.folio_real,
          inm.direccion,
          inm.localidad,
          inm.urbano_rural,
          inm.superficie_total,
          inm.tipo_vivienda,
          inm.valor_catastral,
          inm.gestion,
          userId,
        ],
      );
      console.log(
        `[SeedTributariaBienes] Inmueble creado: ${inm.codigo_catastral}`,
      );
    }

    // -----------------------------------------------------------------
    // 4) Muebles (5 genéricos)
    // -----------------------------------------------------------------
    const mueblesSeed: Array<{
      tipo_bien: string;
      descripcion: string;
      matricula: string;
      marca: string;
      modelo: string;
      anio: number;
      placa: string;
      valor: number;
      codigo_catastral: string;
    }> = [
      {
        tipo_bien: 'VEHICULO',
        descripcion: 'Vehículo Genérico 1',
        matricula: 'MAT-MUE-001',
        marca: 'Marca A',
        modelo: 'Modelo A',
        anio: 2020,
        placa: 'AAA-001',
        valor: 15000.0,
        codigo_catastral: 'CAT-MUE-001',
      },
      {
        tipo_bien: 'VEHICULO',
        descripcion: 'Vehículo Genérico 2',
        matricula: 'MAT-MUE-002',
        marca: 'Marca B',
        modelo: 'Modelo B',
        anio: 2021,
        placa: 'BBB-002',
        valor: 20000.0,
        codigo_catastral: 'CAT-MUE-002',
      },
      {
        tipo_bien: 'MAQUINARIA',
        descripcion: 'Maquinaria Genérica 1',
        matricula: 'MAT-MUE-003',
        marca: 'Marca C',
        modelo: 'Modelo C',
        anio: 2019,
        placa: 'CCC-003',
        valor: 50000.0,
        codigo_catastral: 'CAT-MUE-003',
      },
      {
        tipo_bien: 'VEHICULO',
        descripcion: 'Vehículo Genérico 3',
        matricula: 'MAT-MUE-004',
        marca: 'Marca D',
        modelo: 'Modelo D',
        anio: 2022,
        placa: 'DDD-004',
        valor: 25000.0,
        codigo_catastral: 'CAT-MUE-004',
      },
      {
        tipo_bien: 'EQUIPO',
        descripcion: 'Equipo Genérico 1',
        matricula: 'MAT-MUE-005',
        marca: 'Marca E',
        modelo: 'Modelo E',
        anio: 2018,
        placa: 'EEE-005',
        valor: 10000.0,
        codigo_catastral: 'CAT-MUE-005',
      },
    ];

    for (const mue of mueblesSeed) {
      const existe: Array<{ id: string }> = await queryRunner.query(
        `SELECT id FROM tributaria.mueble WHERE codigo_catastral = $1`,
        [mue.codigo_catastral],
      );
      if (existe.length) {
        console.log(
          `[SeedTributariaBienes] Mueble ya existe: ${mue.codigo_catastral}`,
        );
        continue;
      }
      await queryRunner.query(
        `
        INSERT INTO tributaria.mueble
          (tipo_bien, descripcion, matricula, marca, modelo, anio,
           placa, valor, codigo_catastral, estado, _user_created)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'ACTIVO', $10)
        `,
        [
          mue.tipo_bien,
          mue.descripcion,
          mue.matricula,
          mue.marca,
          mue.modelo,
          mue.anio,
          mue.placa,
          mue.valor,
          mue.codigo_catastral,
          userId,
        ],
      );
      console.log(
        `[SeedTributariaBienes] Mueble creado: ${mue.codigo_catastral}`,
      );
    }

    console.log('[SeedTributariaBienes] Migración completada ✅');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Borrar en orden inverso a las dependencias
    await queryRunner.query(`
      DELETE FROM tributaria.mueble
      WHERE codigo_catastral IN
        ('CAT-MUE-001','CAT-MUE-002','CAT-MUE-003','CAT-MUE-004','CAT-MUE-005')
    `);
    await queryRunner.query(`
      DELETE FROM tributaria.inmueble
      WHERE codigo_catastral IN
        ('CAT-INM-001','CAT-INM-002','CAT-INM-003','CAT-INM-004','CAT-INM-005')
    `);
    await queryRunner.query(`
      DELETE FROM tributaria.subtipo_tramite
      WHERE codigo IN
        ('SUB-GEN-1','SUB-GEN-2','SUB-GEN-3','SUB-GEN-4','SUB-GEN-5')
    `);
    await queryRunner.query(`
      DELETE FROM tributaria.tipo_tramite_tributario
      WHERE codigo IN ('TIPO-GEN-1','TIPO-GEN-2')
    `);
  }
}