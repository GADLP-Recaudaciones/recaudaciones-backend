import { BadRequestException, Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { DataSource } from 'typeorm';
import { QueryReportesDto } from './dto/query-reportes.dto';

type FilaReporte = Record<string, string | number | null | Date>;
type ReporteId = 'tributaria' | 'tramite-aranceles';
type FormatoReporte = 'excel' | 'pdf';
type ResumenArancel = {
  codigo: string;
  descripcion: string;
  cantidad: number;
  monto_total: number;
};

interface ImagenAbierta {
  width: number;
  height: number;
}

const CAMPOS = {
  'tramite-aranceles': [
    ['nro', 'N°'],
    ['nro_tramite', 'N° Trámite'],
    ['sucursal', 'Sucursal'],
    ['ventanilla', 'Ventanilla'],
    ['gestion', 'Gestión'],
    ['fecha_ingreso', 'Fecha Ingreso'],
    ['tipo_tramite', 'Tipo de Trámite'],
    ['arancel_general_codigo', 'Código Arancel General'],
    ['arancel_general', 'Arancel General'],
    ['arancel_detalle_codigo', 'Código Arancel Detallado'],
    ['arancel_detalle', 'Arancel Detallado'],
    ['unidad_ejecutora', 'Unidad Ejecutora'],
    ['titular', 'Titular'],
    ['documento', 'CI / NIT'],
    ['telefono', 'Teléfono'],
    ['estado_tramite', 'Estado del Trámite'],
    ['nro_liquidacion', 'N° Liquidación'],
    ['fecha_liquidacion', 'Fecha Liquidación'],
    ['monto_total', 'Monto Total'],
    ['comprobante', 'N° Comprobante'],
    ['fecha_pago', 'Fecha Pago'],
    ['monto_pagado', 'Monto Pagado'],
    ['banco', 'Banco'],
    ['cuenta', 'Cuenta'],
  ],
  tributaria: [
    ['nro', 'N°'],
    ['nro_tramite', 'N° Trámite'],
    ['sucursal', 'Sucursal'],
    ['ventanilla', 'Ventanilla'],
    ['gestion', 'Gestión'],
    ['fecha_ingreso', 'Fecha Ingreso'],
    ['unidad_ejecutora', 'Unidad Ejecutora'],
    ['tipo_tramite', 'Tipo de Trámite Tributario'],
    ['subtipo', 'Subtipo de Trámite'],
    ['titular', 'Solicitante'],
    ['documento', 'CI / NIT'],
    ['telefono', 'Teléfono'],
    ['estado_tramite', 'Estado del Trámite'],
    ['tipo_bien', 'Tipo de Bien'],
    ['codigo_bien', 'Código Bien Transmitido'],
    ['descripcion_bien', 'Descripción del Bien'],
    ['superficie', 'Superficie Transmitida'],
    ['valor_bien', 'Valor Catastral / Valor Bien'],
    ['enajenantes', 'Enajenante(s)'],
    ['adquirientes', 'Adquiriente(s)'],
    ['parentesco', 'Parentesco'],
    ['nro_liquidacion', 'N° Liquidación'],
    ['fecha_liquidacion', 'Fecha Liquidación'],
    ['base_imponible', 'Base Imponible'],
    ['alicuota', 'Alícuota Aplicada'],
    ['tributo_omitido', 'Tributo Omitido'],
    ['intereses', 'Intereses'],
    ['multa', 'Multa'],
    ['exencion', 'Exención'],
    ['total_pagar', 'Total a Pagar'],
    ['comprobante', 'N° Comprobante'],
    ['fecha_pago', 'Fecha Pago'],
    ['monto_pagado', 'Monto Pagado'],
    ['observaciones', 'Observaciones'],
  ],
} as const;

const CAMPOS_EXCEL = {
  'tramite-aranceles': [...CAMPOS['tramite-aranceles'], ['usuario', 'Usuario']],
  tributaria: [...CAMPOS.tributaria, ['usuario', 'Usuario']],
} as const;

const CAMPOS_PDF_TRIBUTARIA = [
  ['nro_tramite', 'N° Trámite'],
  ['sucursal', 'Sucursal'],
  ['ventanilla', 'Ventanilla'],
  ['gestion', 'Gestión'],
  ['fecha_ingreso', 'Fecha Ingreso'],
  ['unidad_ejecutora', 'Unidad Ejecutora'],
  ['tipo_tramite', 'Tipo de Trámite Tributario'],
  ['subtipo', 'Subtipo de Trámite'],
  ['titular', 'Solicitante'],
  ['documento', 'CI / NIT'],
  ['estado_tramite', 'Estado del Trámite'],
  ['tipo_bien', 'Tipo de Bien'],
  ['fecha_liquidacion', 'Fecha Liquidación'],
  ['fecha_pago', 'Fecha Pago'],
  ['monto_pagado', 'Monto Pagado'],
] as const;

@Injectable()
export class ReportesService {
  private readonly rutaLogoGadlp = path.join(
    process.cwd(),
    'src',
    'assets',
    'logo-gadlp.png',
  );

  private readonly rutaLogoSimple = path.join(
    process.cwd(),
    'src',
    'assets',
    'logo-simple.png',
  );

  constructor(private readonly dataSource: DataSource) {}

  private validarFechas(filtros: QueryReportesDto) {
    if (
      filtros.fecha_desde &&
      filtros.fecha_hasta &&
      filtros.fecha_desde > filtros.fecha_hasta
    ) {
      throw new BadRequestException(
        'La fecha inicial de ingreso no puede ser posterior a la fecha final.',
      );
    }
    if (
      filtros.fecha_liquidacion_desde &&
      filtros.fecha_liquidacion_hasta &&
      filtros.fecha_liquidacion_desde > filtros.fecha_liquidacion_hasta
    )
      throw new BadRequestException(
        'La fecha inicial de liquidación no puede ser posterior a la fecha final.',
      );
  }

  private construirFiltros(filtros: QueryReportesDto, modulo: ReporteId) {
    const condiciones: string[] = [];
    const parametros: unknown[] = [];
    const agregar = (sql: (n: number) => string, valor: unknown) => {
      parametros.push(valor);
      condiciones.push(sql(parametros.length));
    };
    if (filtros.fecha_desde)
      agregar((n) => `fecha_ingreso >= $${n}::date`, filtros.fecha_desde);
    if (filtros.fecha_hasta)
      agregar((n) => `fecha_ingreso <= $${n}::date`, filtros.fecha_hasta);
    if (filtros.fecha_liquidacion_desde) {
      agregar(
        (n) => `fecha_liquidacion >= $${n}::date`,
        filtros.fecha_liquidacion_desde,
      );
    }
    if (filtros.fecha_liquidacion_hasta) {
      agregar(
        (n) => `fecha_liquidacion <= $${n}::date`,
        filtros.fecha_liquidacion_hasta,
      );
    }
    if (modulo === 'tributaria' && filtros.tipo_tramite_id) {
      agregar(
        (n) => `rep.tipo_tramite_id = $${n}::uuid`,
        filtros.tipo_tramite_id,
      );
    }
    if (modulo === 'tributaria' && filtros.subtipo_tramite_id) {
      agregar(
        (n) => `rep.subtipo_tramite_id = $${n}::uuid`,
        filtros.subtipo_tramite_id,
      );
    }
    if (
      modulo === 'tributaria' &&
      filtros.tipo_bien &&
      filtros.tipo_bien !== 'TODOS'
    ) {
      agregar((n) => `upper(rep.tipo_bien) = upper($${n})`, filtros.tipo_bien);
    }
    if (modulo === 'tramite-aranceles' && filtros.arancel_detalle_ids) {
      agregar(
        (n) =>
          `rep.arancel_detalle_id = ANY(string_to_array($${n}, ',')::uuid[])`,
        filtros.arancel_detalle_ids,
      );
    }
    if (filtros.cuenta_bancaria_id) {
      agregar(
        (n) => `EXISTS (
          SELECT 1 FROM pago.pago p
          WHERE p.tramite_id = rep.tramite_id
            AND p.estado = 'ACTIVO' AND p._deleted_at IS NULL
            AND p.estado_pago IN ('PAGADO', 'CONFIRMADO')
            AND p.cuenta_bancaria_id = $${n}::uuid
        )`,
        filtros.cuenta_bancaria_id,
      );
    }
    if (filtros.estado_tramite && filtros.estado_tramite !== 'TODOS') {
      agregar(
        (n) => `upper(rep.estado_tramite) = upper($${n})`,
        filtros.estado_tramite,
      );
    }
    if (filtros.usuario_id) {
      agregar((n) => `rep.usuario_id = $${n}::uuid`, filtros.usuario_id);
    }
    if (filtros.buscar?.trim()) {
      agregar(
        (n) => `rep.texto_busqueda ILIKE $${n}`,
        `%${filtros.buscar.trim()}%`,
      );
    }
    return {
      where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
      parametros,
    };
  }

  private consulta(id: ReporteId, filtros: QueryReportesDto) {
    const comunes = this.construirFiltros(filtros, id);
    if (id === 'tramite-aranceles') {
      return {
        parametros: comunes.parametros,
        sql: `WITH rep AS (
          SELECT t.id AS tramite_id, i.id AS ingreso_id, t._user_created AS usuario_id,
            coalesce(u.username, '—') AS usuario, ad.id AS arancel_detalle_id, t.nro_tramite,
            coalesce(s.nombre, '—') AS sucursal, coalesce(u.ventanilla, '—') AS ventanilla,
            t.gestion, t.fecha_ingreso, coalesce(tt.nombre, '—') AS tipo_tramite,
            coalesce(ag.codigo, '—') AS arancel_general_codigo,
            coalesce(ag.nombre, '—') AS arancel_general,
            coalesce(ad.nro_arancel, '—') AS arancel_detalle_codigo,
            coalesce(ad.descripcion, '—') AS arancel_detalle,
            coalesce(ue.nombre, '—') AS unidad_ejecutora,
            coalesce(nullif(concat_ws(' ', pn.nombres, pn.apellido_paterno, pn.apellido_materno), ''), pj.razon_social, '—') AS titular,
            coalesce(pn.numero_documento, pj.nit, '—') AS documento,
            coalesce(pn.telefono, pj.telefono, '—') AS telefono, t.estado_tramite,
            l.nro_liquidacion, l.fecha AS fecha_liquidacion, l.monto_total,
            pago.comprobante, pago.fecha_pago, pago.monto_pagado, pago.banco, pago.cuenta,
            coalesce(l.observacion, t.observaciones, '') AS observaciones,
            concat_ws(' ',
              t.nro_tramite,
              pn.nombres, pn.apellido_paterno, pn.apellido_materno,
              pn.numero_documento, pn.telefono,
              pj.razon_social, pj.nit, pj.telefono,
              tt.nombre,
              ag.codigo, ag.nombre, ad.nro_arancel, ad.descripcion
            ) AS texto_busqueda
          FROM tramite_vut.ingreso_tramite i
          JOIN tramite.tramite t ON t.id = i.tramite_id
          LEFT JOIN tramite.tipo_tramite tt ON tt.id = t.tipo_tramite_id
          LEFT JOIN seguridad.usuario u ON u.id = t._user_created
          LEFT JOIN catalogo.sucursal s ON s.id = u.sucursal_id
          LEFT JOIN LATERAL (
            SELECT tp.persona_natural_id, tp.persona_juridica_id
            FROM tramite.tramite_persona tp
            WHERE tp.tramite_id = t.id
              AND tp.titular = true
              AND tp.estado = 'ACTIVO'
              AND tp._deleted_at IS NULL
            ORDER BY tp._created_at ASC
            LIMIT 1
          ) tp ON true
          LEFT JOIN catalogo.persona_natural pn ON pn.id = tp.persona_natural_id
          LEFT JOIN catalogo.persona_juridica pj ON pj.id = tp.persona_juridica_id
          LEFT JOIN arancel.arancel_detalle ad ON ad.id = i.arancel_detalle_id
          LEFT JOIN arancel.arancel_general ag ON ag.id = ad.arancel_general_id
          LEFT JOIN arancel.unidad_ejecutora ue ON ue.id = ag.id_unidad_ejecutora
          LEFT JOIN LATERAL (
            SELECT l0.* FROM tramite_vut.liquidacion l0
            WHERE l0.ingreso_tramite_id = i.id AND l0.estado = 'ACTIVO' AND l0._deleted_at IS NULL
          ) l ON true
          LEFT JOIN LATERAL (
            SELECT string_agg(DISTINCT nullif(p.nro_comprobante, ''), ', ') AS comprobante,
              max(p.fecha) AS fecha_pago, sum(p.monto)::numeric(14,2) AS monto_pagado,
              string_agg(DISTINCT b.nombre, ', ') AS banco,
              string_agg(DISTINCT concat_ws(' · ', cb.nro_cuenta, cb.nombre_cuenta), ', ') AS cuenta
            FROM pago.pago p
            LEFT JOIN catalogo.cuenta_bancaria cb ON cb.id = p.cuenta_bancaria_id
            LEFT JOIN catalogo.banco b ON b.id = cb.banco_id
            WHERE p.tramite_id = t.id AND p.estado = 'ACTIVO' AND p._deleted_at IS NULL
              AND p.estado_pago IN ('PAGADO', 'CONFIRMADO')
          ) pago ON true
          WHERE i.estado = 'ACTIVO' AND i._deleted_at IS NULL AND t._deleted_at IS NULL
        ) SELECT row_number() OVER (ORDER BY fecha_ingreso DESC, nro_tramite DESC)::integer AS nro,
          arancel_detalle_id, nro_tramite, sucursal, ventanilla, gestion, fecha_ingreso, tipo_tramite,
          arancel_general_codigo, arancel_general, arancel_detalle_codigo, arancel_detalle,
          unidad_ejecutora,
          titular, documento, telefono, estado_tramite, nro_liquidacion, fecha_liquidacion,
          monto_total, comprobante, fecha_pago, monto_pagado, banco, cuenta,
          observaciones, usuario, usuario_id FROM rep ${comunes.where}
          ORDER BY fecha_ingreso DESC, nro_tramite DESC`,
      };
    }

    return {
      parametros: comunes.parametros,
      sql: `WITH rep AS (
        SELECT t.id AS tramite_id, t._user_created AS usuario_id, coalesce(u.username, '—') AS usuario,
          liq.id AS liquidacion_id, c.id AS calculo_id,
          t.nro_tramite, coalesce(s.nombre, '—') AS sucursal, coalesce(u.ventanilla, '—') AS ventanilla,
          t.gestion, t.fecha_ingreso, 'Tributaria'::text AS unidad_ejecutora,
          tt.id AS tipo_tramite_id, st.id AS subtipo_tramite_id,
          coalesce(tt.nombre, '—') AS tipo_tramite, coalesce(st.nombre, '—') AS subtipo,
          coalesce(nullif(concat_ws(' ', pn.nombres, pn.apellido_paterno, pn.apellido_materno), ''), pj.razon_social, '—') AS titular,
          coalesce(pn.numero_documento, pj.nit, '—') AS documento,
          coalesce(pn.telefono, pj.telefono, '—') AS telefono, t.estado_tramite,
          CASE WHEN liq.inmueble_id IS NOT NULL THEN 'INMUEBLE' WHEN liq.mueble_id IS NOT NULL THEN 'MUEBLE' ELSE '—' END AS tipo_bien,
          coalesce(i.numero_inmueble, m.numero_mueble, '—') AS codigo_bien,
          coalesce(i.direccion, m.descripcion, '—') AS descripcion_bien,
          liq.superficie_trans AS superficie,
          coalesce(i.valor_catastral::text, m.valor::text, '—') AS valor_bien,
          sujetos.enajenantes, sujetos.adquirientes, coalesce(sujetos.parentesco, c.parametros_aplicados->>'parentesco', '—') AS parentesco,
          coalesce(c.id::text, liq.id::text) AS nro_liquidacion,
          coalesce(c.fecha_calculo::date, liq.fecha_liquidacion) AS fecha_liquidacion,
          c.base_imponible, c.alicuota_aplicada AS alicuota, c.tributo_omitido,
          c.intereses, c.multa, c.exencion, c.total_pagar,
          pago.comprobante, pago.fecha_pago, pago.monto_pagado,
          coalesce(liq.observaciones, '') AS observaciones,
          concat_ws(' ',
            t.nro_tramite,
            pn.nombres, pn.apellido_paterno, pn.apellido_materno,
            pn.numero_documento, pn.telefono,
            pj.razon_social, pj.nit, pj.telefono,
            tt.nombre, st.nombre,
            i.numero_inmueble, m.numero_mueble,
            i.direccion, m.descripcion
          ) AS texto_busqueda
        FROM tributaria.liquidacion liq
        JOIN tramite.tramite t ON t.id = liq.tramite_id
        LEFT JOIN tramite.tipo_tramite tt ON tt.id = t.tipo_tramite_id
        LEFT JOIN tributaria.subtipo st ON st.id = liq.subtipo_tramite_id
        LEFT JOIN seguridad.usuario u ON u.id = t._user_created
        LEFT JOIN catalogo.sucursal s ON s.id = u.sucursal_id
        LEFT JOIN LATERAL (
          SELECT tp.persona_natural_id, tp.persona_juridica_id
          FROM tramite.tramite_persona tp
          WHERE tp.tramite_id = t.id
            AND tp.titular = true
            AND tp.estado = 'ACTIVO'
            AND tp._deleted_at IS NULL
          ORDER BY tp._created_at ASC
          LIMIT 1
        ) tp ON true
        LEFT JOIN catalogo.persona_natural pn ON pn.id = tp.persona_natural_id
        LEFT JOIN catalogo.persona_juridica pj ON pj.id = tp.persona_juridica_id
        LEFT JOIN tributaria.inmueble i ON i.id = liq.inmueble_id
        LEFT JOIN tributaria.mueble m ON m.id = liq.mueble_id
        LEFT JOIN LATERAL (
          SELECT c0.* FROM tributaria.calculo_tributario c0
          WHERE c0.liquidacion_id = liq.id AND c0.vigente = true AND c0.estado = 'ACTIVO' AND c0._deleted_at IS NULL
          ORDER BY c0.fecha_calculo DESC LIMIT 1
        ) c ON true
        LEFT JOIN LATERAL (
          SELECT string_agg(DISTINCT CASE WHEN a.rol = 'ENAJENANTE' THEN coalesce(nullif(concat_ws(' ', an.nombres, an.apellido_paterno, an.apellido_materno), ''), aj.razon_social) END, ', ') AS enajenantes,
            string_agg(DISTINCT CASE WHEN a.rol = 'ADQUIRIENTE' THEN coalesce(nullif(concat_ws(' ', rn.nombres, rn.apellido_paterno, rn.apellido_materno), ''), rj.razon_social) END, ', ') AS adquirientes,
            string_agg(DISTINCT a.parentesco, ', ') FILTER (WHERE a.parentesco IS NOT NULL) AS parentesco
          FROM tributaria.actuantes_operacion a
          LEFT JOIN catalogo.persona_natural an ON an.id = a.persona_natural_id AND a.rol = 'ENAJENANTE'
          LEFT JOIN catalogo.persona_juridica aj ON aj.id = a.persona_juridica_id AND a.rol = 'ENAJENANTE'
          LEFT JOIN catalogo.persona_natural rn ON rn.id = a.persona_natural_id AND a.rol = 'ADQUIRIENTE'
          LEFT JOIN catalogo.persona_juridica rj ON rj.id = a.persona_juridica_id AND a.rol = 'ADQUIRIENTE'
          WHERE a.liquidacion_id = liq.id AND a.estado = 'ACTIVO' AND a._deleted_at IS NULL
        ) sujetos ON true
        LEFT JOIN LATERAL (
          SELECT string_agg(DISTINCT nullif(p.nro_comprobante, ''), ', ') AS comprobante,
            max(p.fecha) AS fecha_pago, sum(p.monto)::numeric(14,2) AS monto_pagado
          FROM pago.pago p
          WHERE p.tramite_id = t.id AND p.estado = 'ACTIVO' AND p._deleted_at IS NULL
            AND p.estado_pago IN ('PAGADO', 'CONFIRMADO')
        ) pago ON true
        WHERE liq.estado = 'ACTIVO' AND liq._deleted_at IS NULL AND t._deleted_at IS NULL
      ) SELECT row_number() OVER (ORDER BY fecha_ingreso DESC, nro_tramite DESC)::integer AS nro,
        nro_tramite, sucursal, ventanilla, gestion, fecha_ingreso, unidad_ejecutora, tipo_tramite,
        subtipo, titular, documento, telefono, estado_tramite, tipo_bien, codigo_bien,
        descripcion_bien, superficie, valor_bien, enajenantes, adquirientes, parentesco,
        nro_liquidacion, fecha_liquidacion, base_imponible, alicuota, tributo_omitido,
        intereses, multa, exencion, total_pagar, comprobante, fecha_pago,
        monto_pagado, observaciones, usuario, usuario_id FROM rep ${comunes.where}
        ORDER BY fecha_ingreso DESC, nro_tramite DESC`,
    };
  }

  private consultaPdfTramitesAranceles(filtros: QueryReportesDto) {
    const comunes = this.construirFiltros(filtros, 'tramite-aranceles');
    return {
      parametros: comunes.parametros,
      sql: `WITH rep AS (
        SELECT t.id AS tramite_id, t._user_created AS usuario_id, t.nro_tramite, t.fecha_ingreso,
          l.nro_liquidacion, l.fecha AS fecha_liquidacion,
          coalesce(ue.nombre, ag.nombre, '—') AS dependencia,
          ad.id AS arancel_detalle_id,
          coalesce(ad.nro_arancel, '—') AS nro_arancel,
          coalesce(ad.descripcion, '—') AS descripcion_arancel,
          ld.cantidad, ld.sub_total AS monto,
          t.estado_tramite,
          concat_ws(' ', t.nro_tramite, ad.nro_arancel, ad.descripcion) AS texto_busqueda
        FROM tramite_vut.ingreso_tramite i
        JOIN tramite.tramite t ON t.id = i.tramite_id
        JOIN tramite_vut.liquidacion l ON l.ingreso_tramite_id = i.id
        JOIN tramite_vut.liquidacion_detalle ld ON ld.liquidacion_id = l.id
        JOIN arancel.arancel_detalle ad ON ad.id = ld.arancel_detalle_id
        LEFT JOIN arancel.arancel_general ag ON ag.id = ad.arancel_general_id
        LEFT JOIN arancel.unidad_ejecutora ue ON ue.id = ag.id_unidad_ejecutora
        WHERE i.estado = 'ACTIVO' AND i._deleted_at IS NULL
          AND t._deleted_at IS NULL AND l.estado = 'ACTIVO' AND l._deleted_at IS NULL
          AND ld.estado = 'ACTIVO' AND ld._deleted_at IS NULL
          AND ad.estado = 'ACTIVO' AND ad._deleted_at IS NULL
      ) SELECT fecha_liquidacion, nro_tramite, nro_liquidacion, dependencia,
          nro_arancel, descripcion_arancel, cantidad, monto, usuario_id
        FROM rep ${comunes.where}
        ORDER BY fecha_liquidacion DESC, nro_tramite DESC, nro_liquidacion DESC, nro_arancel ASC`,
    };
  }

  async listarCuentasBancarias() {
    return this.dataSource.query(
      `SELECT cb.id, cb.nro_cuenta, cb.nombre_cuenta, b.nombre AS banco
       FROM catalogo.cuenta_bancaria cb
       JOIN catalogo.banco b ON b.id = cb.banco_id
       WHERE cb.estado = 'ACTIVO' AND cb._deleted_at IS NULL
         AND b.estado = 'ACTIVO' AND b._deleted_at IS NULL
       ORDER BY b.nombre ASC, cb.nombre_cuenta ASC, cb.nro_cuenta ASC`,
    );
  }

  /**
   * Condición común de cuentas bancarias válidas para un módulo:
   * la cuenta debe pertenecer a una unidad organizacional que tenga
   * al menos un tipo de trámite activo del grupo del módulo
   * (ARANCEL para tramite-aranceles, TRIBUTARIO para tributaria).
   */
  private condicionCuentaModulo(modulo: ReporteId) {
    const grupo = modulo === 'tramite-aranceles' ? 'ARANCEL' : 'TRIBUTARIO';
    return `EXISTS (
      SELECT 1 FROM tramite.tipo_tramite tt
      WHERE tt.unidad_organizacional_id = cb.unidad_organizacional_id
        AND upper(tt.grupo) = '${grupo}'
        AND tt.estado = 'ACTIVO'
        AND tt._deleted_at IS NULL
    )`;
  }

  async listarCuentasBancariasPorModulo(modulo: ReporteId) {
    const filtroModulo = this.condicionCuentaModulo(modulo);
    return this.dataSource.query(
      `SELECT cb.id, cb.nro_cuenta, cb.nombre_cuenta, b.nombre AS banco
       FROM catalogo.cuenta_bancaria cb
       JOIN catalogo.banco b ON b.id = cb.banco_id
       WHERE cb.estado = 'ACTIVO' AND cb._deleted_at IS NULL
         AND b.estado = 'ACTIVO' AND b._deleted_at IS NULL
         AND ${filtroModulo}
       ORDER BY b.nombre ASC, cb.nombre_cuenta ASC, cb.nro_cuenta ASC`,
    );
  }

  async listarCuentasBancariasPorUsuario(usuarioId: string, modulo: ReporteId) {
    const filtroModulo = this.condicionCuentaModulo(modulo);
    return this.dataSource.query(
      `SELECT cb.id, cb.nro_cuenta, cb.nombre_cuenta, b.nombre AS banco
       FROM catalogo.cuenta_bancaria cb
       JOIN catalogo.banco b ON b.id = cb.banco_id
       WHERE cb.estado = 'ACTIVO' AND cb._deleted_at IS NULL
         AND b.estado = 'ACTIVO' AND b._deleted_at IS NULL
         AND cb.unidad_organizacional_id IN (
           SELECT uo.id
           FROM seguridad.usuario_unidad_organizacional uuo
           JOIN seguridad.unidad_organizacional uo
             ON uo.id = uuo.unidad_organizacional_id
           WHERE uuo.usuario_id = $1::uuid
             AND uuo.estado = 'ACTIVO'
             AND uuo._deleted_at IS NULL
             AND uo.estado = 'ACTIVO'
             AND uo._deleted_at IS NULL
         )
         AND ${filtroModulo}
       ORDER BY b.nombre ASC, cb.nombre_cuenta ASC, cb.nro_cuenta ASC`,
      [usuarioId],
    );
  }

  async listarUsuariosFiltro() {
    return this.dataSource.query(
      `SELECT id, username,
        coalesce(nullif(trim(concat_ws(' ', nombres, apellido_paterno, apellido_materno)), ''), username) AS nombre
       FROM seguridad.usuario
       WHERE estado = 'ACTIVO' AND _deleted_at IS NULL
       ORDER BY nombres ASC NULLS LAST, apellido_paterno ASC NULLS LAST, username ASC`,
    );
  }

  async listarArancelesDetalle() {
    return this.dataSource.query(
      `SELECT ad.id, ad.nro_arancel, ad.descripcion, ag.nombre AS arancel_general
       FROM arancel.arancel_detalle ad
       JOIN arancel.arancel_general ag ON ag.id = ad.arancel_general_id
       WHERE ad.estado = 'ACTIVO' AND ad._deleted_at IS NULL
         AND ag.estado = 'ACTIVO' AND ag._deleted_at IS NULL
       ORDER BY ad.nro_arancel ASC, ad.descripcion ASC`,
    );
  }

  async listar(id: ReporteId, filtros: QueryReportesDto) {
    this.validarFechas(filtros);
    const consulta = this.consulta(id, filtros);
    const [conteo] = await this.dataSource.query<{ total: number }[]>(
      `SELECT count(*)::integer AS total FROM (${consulta.sql}) AS reporte_filtrado`,
      consulta.parametros,
    );

    const filas = await this.dataSource.query<FilaReporte[]>(
      `${consulta.sql} LIMIT 100`,
      consulta.parametros,
    );
    return {
      total: Number(conteo?.total ?? 0),
      items: filas,
      limite_vista: 100,
    };
  }

  async generar(
    id: ReporteId,
    formato: FormatoReporte,
    filtros: QueryReportesDto,
  ) {
    this.validarFechas(filtros);
    const fechaGeneracion = new Date();
    if (id === 'tramite-aranceles' && formato === 'pdf') {
      const consultaPdf = this.consultaPdfTramitesAranceles(filtros);
      const filasPdf = await this.dataSource.query<FilaReporte[]>(
        consultaPdf.sql,
        consultaPdf.parametros,
      );
      const resumenPdf = this.resumirAranceles(filasPdf);
      const bufferPdf = await this.generarPdfTramitesAranceles(
        filasPdf,
        resumenPdf,
        fechaGeneracion,
      );
      return {
        buffer: bufferPdf,
        filename: `tramite-aranceles-${fechaGeneracion.toISOString().slice(0, 10)}.pdf`,
      };
    }
    if (id === 'tributaria' && formato === 'pdf') {
      const consultaPdf = this.consulta(id, filtros);
      const filasPdf = await this.dataSource.query<FilaReporte[]>(
        consultaPdf.sql,
        consultaPdf.parametros,
      );
      const bufferPdf = await this.generarPdfTributaria(
        filasPdf,
        fechaGeneracion,
      );
      return {
        buffer: bufferPdf,
        filename: `tributaria-${fechaGeneracion.toISOString().slice(0, 10)}.pdf`,
      };
    }
    const consulta = this.consulta(id, filtros);
    const filas = (await this.dataSource.query(
      consulta.sql,
      consulta.parametros,
    )) as FilaReporte[];
    const titulo =
      id === 'tributaria'
        ? 'Reporte de liquidaciones tributarias'
        : 'Reporte de liquidaciones de trámites aranceles';
    const campos = (
      formato === 'excel'
        ? CAMPOS_EXCEL[id]
        : id === 'tributaria'
          ? CAMPOS_PDF_TRIBUTARIA
          : CAMPOS[id]
    ) as readonly (readonly [string, string])[];
    const resumen =
      id === 'tramite-aranceles' ? this.resumirAranceles(filas) : undefined;
    const buffer =
      formato === 'excel'
        ? await this.generarExcel(
            titulo,
            campos,
            filas,
            fechaGeneracion,
            resumen,
          )
        : await this.generarPdf(
            titulo,
            campos,
            filas,
            fechaGeneracion,
            resumen,
          );
    const extension = formato === 'excel' ? 'xlsx' : 'pdf';
    return {
      buffer,
      filename: `${id}-${fechaGeneracion.toISOString().slice(0, 10)}.${extension}`,
    };
  }

  private generarPdfTramitesAranceles(
    filas: FilaReporte[],
    resumen: ResumenArancel[],
    fecha: Date,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'LETTER',
        layout: 'landscape',
        margins: { top: 24, right: 24, bottom: 24, left: 24 },
        bufferPages: true,
      });
      const partes: Buffer[] = [];
      doc.on('data', (parte: Buffer) => partes.push(parte));
      doc.on('end', () => resolve(Buffer.concat(partes)));
      doc.on('error', reject);

      const xInicial = 24;
      const anchos = [58, 72, 82, 108, 72, 208, 76, 68];
      const encabezados = [
        'FECHA',
        'NRO. TRÁMITE',
        'NRO. LIQUIDACIÓN',
        'DEPENDENCIA',
        'NRO ARANCEL',
        'DESCRIPCIÓN ARANCEL',
        'CANT TRÁMITES',
        'MONTO',
      ];
      const anchoTabla = anchos.reduce((total, ancho) => total + ancho, 0);
      const azulInstitucional = '#174d63';
      const formatearFecha = (valor: unknown): string => {
        if (!valor) return '—';
        if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
          return `${String(valor.getDate()).padStart(2, '0')}/${String(valor.getMonth() + 1).padStart(2, '0')}/${valor.getFullYear()}`;
        }
        const texto = String(valor);
        const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
        const fechaParseada = new Date(texto);
        if (Number.isNaN(fechaParseada.getTime())) return texto;
        return `${String(fechaParseada.getDate()).padStart(2, '0')}/${String(fechaParseada.getMonth() + 1).padStart(2, '0')}/${fechaParseada.getFullYear()}`;
      };
      let y = 112;
      let indiceFila = 0;

      const dibujarCabecera = (titulo: string) => {
        this.dibujarLogoSimple(doc, xInicial, 22, 44);
        doc
          .font('Helvetica-Bold')
          .fontSize(14)
          .fillColor(azulInstitucional)
          .text('GOBIERNO AUTÓNOMO DEPARTAMENTAL DE LA PAZ', xInicial, 24, {
            width: anchoTabla,
            align: 'center',
          });
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#334155')
          .text(
            'DIRECCIÓN ESPECIAL DE FINANZAS · VENTANILLA ÚNICA DE TRÁMITES',
            xInicial,
            44,
            { width: anchoTabla, align: 'center' },
          );
        doc
          .moveTo(xInicial, 62)
          .lineTo(xInicial + anchoTabla, 62)
          .lineWidth(1.2)
          .strokeColor(azulInstitucional)
          .stroke();
        doc
          .font('Helvetica-Bold')
          .fontSize(12)
          .fillColor('#172b3a')
          .text(titulo, xInicial, 71, { width: anchoTabla, align: 'center' });
        doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#52616b')
          .text(
            `Generado el ${formatearFecha(fecha)} · ${filas.length} registros`,
            xInicial,
            91,
            { width: anchoTabla, align: 'right' },
          );
      };

      const dibujarFila = (valores: string[], encabezado = false) => {
        doc
          .font(encabezado ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(encabezado ? 7 : 7.5);
        const alto = encabezado
          ? 24
          : (() => {
              doc.font('Helvetica').fontSize(7.5);
              return Math.max(
                22,
                ...valores.map(
                  (valor, indice) =>
                    doc.heightOfString(valor, { width: anchos[indice] - 8 }) +
                    8,
                ),
              );
            })();
        let x = xInicial;
        valores.forEach((valor, indice) => {
          const ancho = anchos[indice];
          if (encabezado)
            doc
              .rect(x, y, ancho, alto)
              .fillAndStroke(azulInstitucional, '#ffffff');
          else
            doc
              .rect(x, y, ancho, alto)
              .fillAndStroke(
                indiceFila % 2 === 0 ? '#f4f8fa' : '#ffffff',
                '#d3dde3',
              );
          doc
            .font(encabezado ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(encabezado ? 7 : 7.5)
            .fillColor(encabezado ? '#ffffff' : '#111111')
            .text(valor, x + 3, y + 4, {
              width: ancho - 6,
              height: alto - 7,
              align:
                indice === 3 || indice === 5
                  ? 'center'
                  : indice > 5
                    ? 'right'
                    : 'center',
              ellipsis: true,
            });
          x += ancho;
        });
        y += alto;
      };

      dibujarCabecera('REPORTE DE TRÁMITES Y ARANCELES');
      const dibujarEncabezado = () => dibujarFila(encabezados, true);
      dibujarEncabezado();
      for (const fila of filas) {
        const valores = [
          formatearFecha(fila.fecha_liquidacion),
          String(fila.nro_tramite ?? '—'),
          String(fila.nro_liquidacion ?? '—'),
          String(fila.dependencia ?? '—'),
          String(fila.nro_arancel ?? '—'),
          String(fila.descripcion_arancel ?? '—'),
          String(fila.cantidad ?? 0),
          (Number(fila.monto ?? 0) || 0).toLocaleString('es-BO', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
        ];
        doc.font('Helvetica').fontSize(7.5);
        const alto = Math.max(
          22,
          ...valores.map(
            (valor, indice) =>
              doc.heightOfString(valor, { width: anchos[indice] - 8 }) + 8,
          ),
        );
        if (y + alto > doc.page.height - 24) {
          doc.addPage();
          y = 112;
          dibujarCabecera('REPORTE DE TRÁMITES Y ARANCELES · CONTINUACIÓN');
          dibujarEncabezado();
        }
        dibujarFila(valores);
        indiceFila += 1;
      }

      const altoResumenEstimado = 50 + (resumen.length + 2) * 24;
      if (y + altoResumenEstimado > doc.page.height - 24) {
        doc.addPage();
        dibujarCabecera('RESUMEN AGRUPADO POR ARANCEL DETALLADO');
        y = 112;
      } else {
        y += 18;
      }
      const anchosResumen = [100, 370, 120, 154];
      const encabezadosResumen = [
        'NRO ARANCEL',
        'DESCRIPCIÓN ARANCEL',
        'CANT TRÁMITES',
        'MONTO TOTAL',
      ];
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor(azulInstitucional)
        .text('RESUMEN AGRUPADO POR ARANCEL DETALLADO', xInicial, y, {
          width: anchoTabla,
          align: 'center',
        });
      y += 20;
      const dibujarFilaResumen = (
        valores: string[],
        encabezado = false,
      ): void => {
        const alto = 24;
        if (y + alto > doc.page.height - 24) {
          doc.addPage();
          dibujarCabecera(
            'RESUMEN AGRUPADO POR ARANCEL DETALLADO · CONTINUACIÓN',
          );
          y = 112;
          if (!encabezado) dibujarFilaResumen(encabezadosResumen, true);
        }
        let x = xInicial;
        valores.forEach((valor, indice) => {
          const ancho = anchosResumen[indice];
          if (encabezado)
            doc.rect(x, y, ancho, alto).fillAndStroke('#161616', '#161616');
          else doc.rect(x, y, ancho, alto).fillAndStroke('#ffffff', '#161616');
          doc
            .font(encabezado ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(8)
            .fillColor(encabezado ? '#ffffff' : '#111111')
            .text(valor, x + 4, y + 7, {
              width: ancho - 8,
              height: alto - 8,
              align: indice > 1 ? 'right' : 'left',
              ellipsis: true,
            });
          x += ancho;
        });
        y += alto;
      };
      dibujarFilaResumen(encabezadosResumen, true);
      resumen.forEach((item) =>
        dibujarFilaResumen([
          item.codigo,
          item.descripcion,
          String(item.cantidad),
          item.monto_total.toLocaleString('es-BO', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
        ]),
      );
      dibujarFilaResumen([
        'TOTAL',
        '',
        String(resumen.reduce((suma, item) => suma + item.cantidad, 0)),
        resumen
          .reduce((suma, item) => suma + item.monto_total, 0)
          .toLocaleString('es-BO', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
      ]);
      this.aplicarMarcaDeAguaEnTodasLasPaginas(doc);
      doc.end();
    });
  }

  private resumirAranceles(filas: FilaReporte[]): ResumenArancel[] {
    const grupos = new Map<string, ResumenArancel>();
    for (const fila of filas) {
      const codigo = String(
        fila.arancel_detalle_codigo ?? fila.nro_arancel ?? '—',
      );
      const descripcion = String(
        fila.arancel_detalle ?? fila.descripcion_arancel ?? '—',
      );
      const llave = `${codigo}\u0000${descripcion}`;
      const resumen = grupos.get(llave) ?? {
        codigo,
        descripcion,
        cantidad: 0,
        monto_total: 0,
      };
      resumen.cantidad += Number(fila.cantidad ?? 1) || 1;
      resumen.monto_total += Number(fila.monto ?? fila.monto_total ?? 0) || 0;
      grupos.set(llave, resumen);
    }
    return [...grupos.values()].sort((a, b) =>
      a.codigo.localeCompare(b.codigo, 'es'),
    );
  }

  private generarPdfTributaria(
    filas: FilaReporte[],
    fecha: Date,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'LEGAL',
        layout: 'landscape',
        margins: { top: 22, right: 26, bottom: 24, left: 26 },
        bufferPages: true,
      });
      const partes: Buffer[] = [];
      doc.on('data', (parte: Buffer) => partes.push(parte));
      doc.on('end', () => resolve(Buffer.concat(partes)));
      doc.on('error', reject);

      const azul = '#174d63';
      const xInicial = 26;
      const anchos = [
        64, 66, 50, 42, 60, 68, 78, 66, 86, 56, 62, 54, 62, 60, 58,
      ];
      const anchoTabla = anchos.reduce((suma, ancho) => suma + ancho, 0);
      const encabezados = [
        'N° TRÁMITE',
        'SUCURSAL',
        'VENTANILLA',
        'GESTIÓN',
        'FECHA\nINGRESO',
        'UNIDAD\nEJECUTORA',
        'TIPO DE TRÁMITE\nTRIBUTARIO',
        'SUBTIPO DE\nTRÁMITE',
        'SOLICITANTE',
        'CI / NIT',
        'ESTADO DEL\nTRÁMITE',
        'TIPO DE\nBIEN',
        'FECHA\nLIQUIDACIÓN',
        'FECHA\nPAGO',
        'MONTO\nPAGADO',
      ];
      const fechaCorta = (valor: unknown): string => {
        if (!valor) return '—';
        if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
          return `${String(valor.getDate()).padStart(2, '0')}/${String(valor.getMonth() + 1).padStart(2, '0')}/${valor.getFullYear()}`;
        }
        const texto = String(valor);
        const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
        const parseada = new Date(texto);
        if (Number.isNaN(parseada.getTime())) return texto;
        return `${String(parseada.getDate()).padStart(2, '0')}/${String(parseada.getMonth() + 1).padStart(2, '0')}/${parseada.getFullYear()}`;
      };
      let y = 0;
      let numeroFila = 0;

      const dibujarCabeceraReporte = (continuacion = false) => {
        this.dibujarLogoSimple(doc, xInicial, 20, 44);
        doc
          .font('Helvetica-Bold')
          .fontSize(13)
          .fillColor(azul)
          .text('GOBIERNO AUTÓNOMO DEPARTAMENTAL DE LA PAZ', xInicial, 22, {
            width: anchoTabla,
            align: 'center',
          });
        doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#334155')
          .text(
            'DIRECCIÓN ESPECIAL DE FINANZAS · VENTANILLA ÚNICA DE TRÁMITES',
            xInicial,
            40,
            { width: anchoTabla, align: 'center' },
          );
        doc
          .moveTo(xInicial, 56)
          .lineTo(xInicial + anchoTabla, 56)
          .lineWidth(1.2)
          .strokeColor(azul)
          .stroke();
        doc
          .font('Helvetica-Bold')
          .fontSize(11)
          .fillColor('#172b3a')
          .text(
            `REPORTE DE LIQUIDACIONES TRIBUTARIAS${continuacion ? ' · CONTINUACIÓN' : ''}`,
            xInicial,
            64,
            { width: anchoTabla, align: 'center' },
          );
        doc
          .font('Helvetica')
          .fontSize(7.5)
          .fillColor('#52616b')
          .text(
            `Generado el ${fecha.toLocaleString('es-BO')} · ${filas.length} registros`,
            xInicial,
            82,
            { width: anchoTabla, align: 'right' },
          );
        y = 99;
      };

      const dibujarFila = (valores: string[], esEncabezado = false) => {
        const tamanoFuente = esEncabezado ? 6.1 : 6.5;
        doc
          .font(esEncabezado ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(tamanoFuente);
        const alto = esEncabezado
          ? 30
          : Math.max(
              23,
              ...valores.map(
                (valor, indice) =>
                  doc.heightOfString(valor, { width: anchos[indice] - 6 }) + 8,
              ),
            );
        let x = xInicial;
        valores.forEach((valor, indice) => {
          const ancho = anchos[indice];
          if (esEncabezado)
            doc.rect(x, y, ancho, alto).fillAndStroke(azul, '#ffffff');
          else
            doc
              .rect(x, y, ancho, alto)
              .fillAndStroke(
                numeroFila % 2 === 0 ? '#f1f6f8' : '#ffffff',
                '#cbd5dc',
              );
          doc
            .font(esEncabezado ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(tamanoFuente)
            .fillColor(esEncabezado ? '#ffffff' : '#1f2933')
            .text(valor, x + 3, y + (esEncabezado ? 5 : 4), {
              width: ancho - 6,
              height: alto - 7,
              align: indice === 8 ? 'left' : indice === 14 ? 'right' : 'center',
              ellipsis: true,
            });
          x += ancho;
        });
        y += alto;
      };

      const dibujarEncabezadoTabla = () => dibujarFila(encabezados, true);
      dibujarCabeceraReporte();
      dibujarEncabezadoTabla();
      for (const fila of filas) {
        const valores = [
          String(fila.nro_tramite ?? '—'),
          String(fila.sucursal ?? '—'),
          String(fila.ventanilla ?? '—'),
          String(fila.gestion ?? '—'),
          fechaCorta(fila.fecha_ingreso),
          String(fila.unidad_ejecutora ?? '—'),
          String(fila.tipo_tramite ?? '—'),
          String(fila.subtipo ?? '—'),
          String(fila.titular ?? '—'),
          String(fila.documento ?? '—'),
          String(fila.estado_tramite ?? '—'),
          String(fila.tipo_bien ?? '—'),
          fechaCorta(fila.fecha_liquidacion),
          fechaCorta(fila.fecha_pago),
          Number(fila.monto_pagado ?? 0).toLocaleString('es-BO', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
        ];
        doc.font('Helvetica').fontSize(6.5);
        const alto = Math.max(
          23,
          ...valores.map(
            (valor, indice) =>
              doc.heightOfString(valor, { width: anchos[indice] - 6 }) + 8,
          ),
        );
        if (y + alto > doc.page.height - 24) {
          doc.addPage();
          dibujarCabeceraReporte(true);
          dibujarEncabezadoTabla();
        }
        dibujarFila(valores);
        numeroFila += 1;
      }
      if (filas.length === 0) {
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#52616b')
          .text(
            'No se encontraron registros para los filtros seleccionados.',
            xInicial,
            y + 18,
            { width: anchoTabla, align: 'center' },
          );
      }
      this.aplicarMarcaDeAguaEnTodasLasPaginas(doc);
      doc.end();
    });
  }

  private async generarExcel(
    titulo: string,
    campos: readonly (readonly [string, string])[],
    filas: FilaReporte[],
    fecha: Date,
    resumen?: ResumenArancel[],
  ): Promise<Buffer> {
    const libro = new ExcelJS.Workbook();

    libro.creator = 'Sistema de Recaudaciones - GADLP';
    libro.subject = titulo;
    libro.title = titulo;
    libro.created = fecha;
    libro.modified = fecha;
    libro.company = 'Gobierno Autónomo Departamental de La Paz';

    const AZUL = '174D63';
    const AZUL_CLARO = 'EAF1F5';
    const CELESTE = '17617A';
    const BLANCO = 'FFFFFF';
    const GRIS = '64748B';
    const BORDE = 'D8E2E8';
    const FILA_PAR = 'F2F6F8';

    const formatoMoneda = '#,##0.00';
    const formatoFecha = 'dd/mm/yyyy';

    const camposMonetarios = [
      'monto_total',
      'monto_pagado',
      'base_imponible',
      'alicuota',
      'tributo_omitido',
      'intereses',
      'multa',
      'exencion',
      'total_pagar',
    ];

    const camposFecha = ['fecha_ingreso', 'fecha_liquidacion', 'fecha_pago'];

    // =====================================================
    // CONVERSIÓN SEGURA DE VALORES
    // =====================================================

    const convertirATexto = (valor: unknown): string => {
      if (typeof valor === 'string') return valor;

      if (typeof valor === 'number') {
        return Number.isFinite(valor) ? valor.toString() : '';
      }

      if (typeof valor === 'boolean') {
        return valor.toString();
      }

      if (valor instanceof Date) {
        return Number.isNaN(valor.getTime()) ? '' : valor.toISOString();
      }

      return '';
    };

    const convertirValor = (
      clave: string,
      valor: unknown,
    ): string | number | boolean | Date => {
      if (valor === null || valor === undefined) return '';

      if (valor instanceof Date) {
        return Number.isNaN(valor.getTime()) ? '' : valor;
      }

      if (camposMonetarios.includes(clave)) {
        if (typeof valor === 'number') {
          return Number.isFinite(valor) ? valor : '';
        }

        if (typeof valor === 'string') {
          const numero = Number(valor);
          return Number.isFinite(numero) ? numero : valor;
        }

        return convertirATexto(valor);
      }

      if (
        camposFecha.includes(clave) ||
        clave.includes('codigo') ||
        clave.includes('documento') ||
        clave.includes('nro') ||
        clave === 'gestion' ||
        clave === 'telefono'
      ) {
        return convertirATexto(valor);
      }

      if (
        typeof valor === 'string' ||
        typeof valor === 'number' ||
        typeof valor === 'boolean'
      ) {
        return valor;
      }

      return convertirATexto(valor);
    };

    // =====================================================
    // CONFIGURACIÓN DE IMPRESIÓN
    // =====================================================

    const configurarImpresion = (
      hoja: ExcelJS.Worksheet,
      ultimaColumna: number,
      ultimaFila: number,
    ) => {
      hoja.pageSetup = {
        paperSize: 9,
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        margins: {
          left: 0.25,
          right: 0.25,
          top: 0.55,
          bottom: 0.55,
          header: 0.2,
          footer: 0.2,
        },
        horizontalCentered: true,
      };

      hoja.pageSetup.printTitlesRow = '1:6';

      hoja.pageSetup.printArea = `A1:${hoja.getColumn(ultimaColumna).letter}${ultimaFila}`;

      hoja.headerFooter.oddFooter =
        '&L&Gobierno Autónomo Departamental de La Paz' + '&R Página &P de &N';
    };

    // =====================================================
    // HOJA PRINCIPAL: REPORTE
    // =====================================================

    const hoja = libro.addWorksheet('Reporte', {
      views: [
        {
          state: 'frozen',
          xSplit: 0,
          ySplit: 6,
          showGridLines: false,
          zoomScale: 85,
        },
      ],
      properties: {
        defaultRowHeight: 21,
      },
    });

    const cantidadColumnas = campos.length;

    // Encabezado institucional.
    hoja.mergeCells(1, 1, 1, cantidadColumnas);

    const institucion = hoja.getCell(1, 1);
    institucion.value = 'GOBIERNO AUTÓNOMO DEPARTAMENTAL DE LA PAZ';

    institucion.font = {
      name: 'Arial',
      bold: true,
      size: 16,
      color: { argb: BLANCO },
    };

    institucion.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: AZUL },
    };

    institucion.alignment = {
      horizontal: 'center',
      vertical: 'middle',
    };

    hoja.getRow(1).height = 36;

    // Dependencia institucional.
    hoja.mergeCells(2, 1, 2, cantidadColumnas);

    const dependencia = hoja.getCell(2, 1);
    dependencia.value =
      'DIRECCIÓN ESPECIAL DE FINANZAS · VENTANILLA ÚNICA DE TRÁMITES';

    dependencia.font = {
      name: 'Arial',
      size: 10,
      color: { argb: AZUL },
      bold: true,
    };

    dependencia.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: AZUL_CLARO },
    };

    dependencia.alignment = {
      horizontal: 'center',
      vertical: 'middle',
    };

    hoja.getRow(2).height = 25;

    // Título del reporte.
    hoja.mergeCells(3, 1, 3, cantidadColumnas);

    const tituloCelda = hoja.getCell(3, 1);
    tituloCelda.value = titulo.toLocaleUpperCase('es-BO');

    tituloCelda.font = {
      name: 'Arial',
      bold: true,
      size: 13,
      color: { argb: AZUL },
    };

    tituloCelda.alignment = {
      horizontal: 'center',
      vertical: 'middle',
    };

    hoja.getRow(3).height = 30;

    // Información de generación.
    hoja.mergeCells(4, 1, 4, cantidadColumnas);

    const informacion = hoja.getCell(4, 1);
    informacion.value =
      `Fecha de generación: ${fecha.toLocaleString('es-BO')}  |  ` +
      `Total de registros: ${filas.length}`;

    informacion.font = {
      name: 'Arial',
      italic: true,
      size: 9,
      color: { argb: GRIS },
    };

    informacion.alignment = {
      horizontal: 'right',
      vertical: 'middle',
    };

    hoja.getRow(4).height = 23;
    hoja.getRow(5).height = 9;

    // =====================================================
    // ENCABEZADOS DE TODAS LAS COLUMNAS
    // =====================================================

    const encabezados = hoja.getRow(6);

    campos.forEach(([, etiqueta], indice) => {
      const celda = encabezados.getCell(indice + 1);

      celda.value = etiqueta;

      celda.font = {
        name: 'Arial',
        bold: true,
        size: 9,
        color: { argb: BLANCO },
      };

      celda.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: CELESTE },
      };

      celda.alignment = {
        horizontal: 'center',
        vertical: 'middle',
        wrapText: true,
      };

      celda.border = {
        top: { style: 'thin', color: { argb: BLANCO } },
        bottom: { style: 'thin', color: { argb: BLANCO } },
        left: { style: 'thin', color: { argb: BLANCO } },
        right: { style: 'thin', color: { argb: BLANCO } },
      };
    });

    encabezados.height = 42;

    // =====================================================
    // DATOS DEL REPORTE
    // =====================================================

    filas.forEach((fila, indice) => {
      const numeroFila = indice + 7;
      const row = hoja.getRow(numeroFila);

      campos.forEach(([clave], indiceColumna) => {
        const celda = row.getCell(indiceColumna + 1);
        const valor = convertirValor(clave, fila[clave]);

        celda.value = valor;

        celda.font = {
          name: 'Arial',
          size: 9,
          color: { argb: '263746' },
        };

        celda.alignment = {
          vertical: 'middle',
          horizontal: camposMonetarios.includes(clave)
            ? 'right'
            : camposFecha.includes(clave)
              ? 'center'
              : 'left',
          wrapText: true,
        };

        celda.border = {
          bottom: {
            style: 'hair',
            color: { argb: BORDE },
          },
        };

        if (camposMonetarios.includes(clave)) {
          celda.numFmt = clave === 'alicuota' ? '#,##0.0000"%"' : formatoMoneda;
        }

        if (camposFecha.includes(clave)) {
          celda.numFmt = formatoFecha;
        }

        if (indice % 2 === 1) {
          celda.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: FILA_PAR },
          };
        }
      });

      row.height = 24;
    });

    // =====================================================
    // ANCHOS DE COLUMNAS
    // =====================================================

    hoja.columns = campos.map(([clave, etiqueta]) => {
      let ancho = Math.max(14, etiqueta.length + 3);

      if (
        [
          'titular',
          'descripcion_bien',
          'observaciones',
          'arancel_detalle',
          'enajenantes',
          'adquirientes',
        ].includes(clave)
      ) {
        ancho = 30;
      }

      if (['documento', 'telefono', 'comprobante'].includes(clave)) {
        ancho = 18;
      }

      if (camposMonetarios.includes(clave)) {
        ancho = 18;
      }

      if (camposFecha.includes(clave)) {
        ancho = 17;
      }

      if (clave === 'usuario') {
        ancho = 22;
      }

      return {
        key: clave,
        width: Math.min(ancho, 34),
      };
    });

    // =====================================================
    // FILTROS Y CONFIGURACIÓN DE HOJA
    // =====================================================

    if (filas.length > 0) {
      hoja.autoFilter = {
        from: { row: 6, column: 1 },
        to: {
          row: 6,
          column: cantidadColumnas,
        },
      };
    }

    const ultimaFila = Math.max(6, filas.length + 6);

    configurarImpresion(hoja, cantidadColumnas, ultimaFila);

    // =====================================================
    // SEGUNDA HOJA: RESUMEN DE ARANCELES
    // =====================================================

    if (resumen) {
      const resumenHoja = libro.addWorksheet('Resumen', {
        views: [
          {
            state: 'frozen',
            ySplit: 6,
            showGridLines: false,
            zoomScale: 95,
          },
        ],
      });

      resumenHoja.columns = [
        { key: 'codigo', width: 22 },
        { key: 'descripcion', width: 48 },
        { key: 'cantidad', width: 20 },
        { key: 'monto', width: 24 },
      ];

      // Encabezado institucional.
      resumenHoja.mergeCells('A1:D1');

      const encabezadoInstitucional = resumenHoja.getCell('A1');

      encabezadoInstitucional.value =
        'GOBIERNO AUTÓNOMO DEPARTAMENTAL DE LA PAZ';

      encabezadoInstitucional.font = {
        name: 'Arial',
        bold: true,
        size: 16,
        color: { argb: BLANCO },
      };

      encabezadoInstitucional.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: AZUL },
      };

      encabezadoInstitucional.alignment = {
        horizontal: 'center',
        vertical: 'middle',
      };

      resumenHoja.getRow(1).height = 38;

      // Dependencia.
      resumenHoja.mergeCells('A2:D2');

      resumenHoja.getCell('A2').value =
        'DIRECCIÓN ESPECIAL DE FINANZAS · VENTANILLA ÚNICA DE TRÁMITES';

      resumenHoja.getCell('A2').font = {
        name: 'Arial',
        size: 10,
        bold: true,
        color: { argb: AZUL },
      };

      resumenHoja.getCell('A2').fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: AZUL_CLARO },
      };

      resumenHoja.getCell('A2').alignment = {
        horizontal: 'center',
        vertical: 'middle',
      };

      resumenHoja.getRow(2).height = 25;

      // Título.
      resumenHoja.mergeCells('A3:D3');

      resumenHoja.getCell('A3').value = 'RESUMEN GENERAL POR ARANCEL DETALLADO';

      resumenHoja.getCell('A3').font = {
        name: 'Arial',
        bold: true,
        size: 13,
        color: { argb: AZUL },
      };

      resumenHoja.getCell('A3').alignment = {
        horizontal: 'center',
        vertical: 'middle',
      };

      resumenHoja.getRow(3).height = 30;

      // Fecha y cantidad.
      resumenHoja.mergeCells('A4:D4');

      resumenHoja.getCell('A4').value =
        `Fecha de generación: ${fecha.toLocaleString('es-BO')}  |  ` +
        `Total de registros: ${filas.length}`;

      resumenHoja.getCell('A4').font = {
        name: 'Arial',
        italic: true,
        size: 9,
        color: { argb: GRIS },
      };

      resumenHoja.getCell('A4').alignment = {
        horizontal: 'right',
        vertical: 'middle',
      };

      resumenHoja.getRow(4).height = 24;
      resumenHoja.getRow(5).height = 9;

      // Encabezados del resumen.
      const encabezadoResumen = resumenHoja.getRow(6);

      ['Código', 'Arancel detallado', 'Cantidad', 'Monto total (Bs.)'].forEach(
        (valor, indice) => {
          const celda = encabezadoResumen.getCell(indice + 1);

          celda.value = valor;

          celda.font = {
            name: 'Arial',
            bold: true,
            size: 10,
            color: { argb: BLANCO },
          };

          celda.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: CELESTE },
          };

          celda.alignment = {
            horizontal: 'center',
            vertical: 'middle',
          };

          celda.border = {
            bottom: {
              style: 'thin',
              color: { argb: BLANCO },
            },
          };
        },
      );

      encabezadoResumen.height = 32;

      // Registros agrupados.
      resumen.forEach((item, indice) => {
        const row = resumenHoja.getRow(indice + 7);

        row.values = [
          item.codigo,
          item.descripcion,
          item.cantidad,
          item.monto_total,
        ];

        row.font = {
          name: 'Arial',
          size: 10,
          color: { argb: '263746' },
        };

        row.alignment = {
          vertical: 'middle',
        };

        row.getCell(3).alignment = {
          horizontal: 'right',
          vertical: 'middle',
        };

        row.getCell(4).alignment = {
          horizontal: 'right',
          vertical: 'middle',
        };

        row.getCell(4).numFmt = formatoMoneda;

        row.eachCell((celda) => {
          celda.border = {
            bottom: {
              style: 'thin',
              color: { argb: BORDE },
            },
          };

          if (indice % 2 === 1) {
            celda.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: FILA_PAR },
            };
          }
        });

        row.height = 25;
      });

      // Totales generales.
      const filaTotal = resumen.length + 7;
      const total = resumenHoja.getRow(filaTotal);

      total.getCell(1).value = 'TOTAL GENERAL';
      total.getCell(2).value = '';

      total.getCell(3).value = resumen.reduce(
        (suma, item) => suma + item.cantidad,
        0,
      );

      total.getCell(4).value = resumen.reduce(
        (suma, item) => suma + item.monto_total,
        0,
      );

      total.getCell(4).numFmt = formatoMoneda;

      total.eachCell((celda) => {
        celda.font = {
          name: 'Arial',
          bold: true,
          size: 11,
          color: { argb: BLANCO },
        };

        celda.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: AZUL },
        };

        celda.alignment = {
          vertical: 'middle',
          horizontal: 'right',
        };

        celda.border = {
          top: {
            style: 'medium',
            color: { argb: CELESTE },
          },
        };
      });

      total.getCell(1).alignment = {
        horizontal: 'left',
        vertical: 'middle',
      };

      total.height = 32;

      resumenHoja.autoFilter = {
        from: { row: 6, column: 1 },
        to: {
          row: 6,
          column: 4,
        },
      };

      configurarImpresion(resumenHoja, 4, filaTotal);
    }

    // =====================================================
    // GENERACIÓN DEL ARCHIVO
    // =====================================================

    const buffer = await libro.xlsx.writeBuffer();

    return Buffer.from(buffer);
  }

  private generarPdf(
    titulo: string,
    campos: readonly (readonly [string, string])[],
    filas: FilaReporte[],
    fecha: Date,
    resumen?: ResumenArancel[],
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'LETTER',
        layout: 'portrait',
        margins: { top: 38, right: 38, bottom: 38, left: 38 },
        bufferPages: false,
      });
      const partes: Buffer[] = [];
      doc.on('data', (parte: Buffer) => partes.push(parte));
      doc.on('end', () => resolve(Buffer.concat(partes)));
      doc.on('error', reject);
      doc
        .font('Helvetica-Bold')
        .fontSize(15)
        .fillColor('#174d63')
        .text(titulo, { align: 'center' });
      doc
        .moveDown(0.35)
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#52616b')
        .text(
          `Generado: ${fecha.toLocaleString('es-BO')}    Registros encontrados: ${filas.length}`,
          { align: 'center' },
        );
      doc.moveDown(1);
      if (!filas.length) {
        doc
          .fontSize(11)
          .fillColor('#333333')
          .text('No se encontraron registros para los filtros seleccionados.', {
            align: 'center',
          });
      }
      filas.forEach((fila, indice) => {
        if (indice > 0) doc.addPage();
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor('#174d63')
          .text(
            `Registro ${indice + 1} · Trámite ${String(fila.nro_tramite ?? '—')}`,
          );
        doc.moveDown(0.45);
        const pares: (readonly (readonly [string, string])[])[] = [];
        for (let i = 0; i < campos.length; i += 2)
          pares.push(
            campos
              .slice(i, i + 2)
              .map(
                ([key, label]) => [label, String(fila[key] ?? '—')] as const,
              ),
          );
        const margenIzq = 38;
        const anchoMitad = (doc.page.width - 76) / 2;
        let y = doc.y;
        for (const [indicePar, par] of pares.entries()) {
          if (y > doc.page.height - 62) {
            doc.addPage();
            y = 40;
            doc
              .font('Helvetica-Bold')
              .fontSize(9)
              .fillColor('#174d63')
              .text(
                `Trámite ${String(fila.nro_tramite ?? '—')} · Detalle`,
                margenIzq,
                y,
              );
            y += 18;
          }
          let alto = 21;
          for (const [index, [etiqueta, valor]] of par.entries()) {
            const x = margenIzq + (index > 0 ? anchoMitad : 0);
            doc.font('Helvetica').fontSize(8);
            const textoAltura = doc.heightOfString(valor, {
              width: anchoMitad - 100,
            });
            alto = Math.max(alto, textoAltura + 10);
            doc
              .font('Helvetica-Bold')
              .fontSize(7)
              .fillColor('#52616b')
              .text(etiqueta, x, y, {
                width: 94,
                height: alto,
                ellipsis: true,
              });
            doc
              .font('Helvetica')
              .fontSize(8)
              .fillColor('#172b36')
              .text(valor, x + 96, y, {
                width: anchoMitad - 102,
                height: alto,
              });
          }
          doc
            .moveTo(margenIzq, y + alto)
            .lineTo(doc.page.width - margenIzq, y + alto)
            .strokeColor('#d9e2e7')
            .lineWidth(0.5)
            .stroke();
          y += alto;
          if (indicePar === pares.length - 1) doc.y = y + 6;
        }
      });
      if (resumen) {
        doc.addPage();
        doc
          .font('Helvetica-Bold')
          .fontSize(13)
          .fillColor('#174d63')
          .text('Resumen agrupado por arancel detallado', { align: 'center' });
        doc.moveDown(0.8);
        const x = 38;
        const widths = [82, 266, 72, 116];
        const headers = [
          'Código',
          'Arancel detallado',
          'Cantidad',
          'Monto total (Bs.)',
        ];
        const anchoTabla = widths.reduce((suma, ancho) => suma + ancho, 0);
        const dibujarFila = (valores: string[], encabezado = false) => {
          const altura = 24;
          if (doc.y + altura > doc.page.height - 48) doc.addPage();
          let xActual = x;
          valores.forEach((valor, indice) => {
            const ancho = widths[indice];
            if (encabezado)
              doc.rect(xActual, doc.y, ancho, altura).fill('#17617a');
            else doc.rect(xActual, doc.y, ancho, altura).stroke('#d9e2e7');
            doc
              .font(encabezado ? 'Helvetica-Bold' : 'Helvetica')
              .fontSize(8)
              .fillColor(encabezado ? '#ffffff' : '#172b36')
              .text(valor, xActual + 4, doc.y + 7, {
                width: ancho - 8,
                height: altura - 8,
                ellipsis: true,
                align: indice > 1 ? 'right' : 'left',
              });
            xActual += ancho;
          });
          doc.y += altura;
        };
        dibujarFila(headers, true);
        for (const item of resumen) {
          dibujarFila([
            item.codigo,
            item.descripcion,
            String(item.cantidad),
            item.monto_total.toLocaleString('es-BO', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }),
          ]);
        }
        dibujarFila([
          'TOTAL',
          '',
          String(resumen.reduce((suma, item) => suma + item.cantidad, 0)),
          resumen
            .reduce((suma, item) => suma + item.monto_total, 0)
            .toLocaleString('es-BO', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }),
        ]);
        doc
          .moveDown(0.4)
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor('#172b36')
          .text(
            `Trámites: ${filas.length}     Monto total: Bs ${resumen.reduce((suma, item) => suma + item.monto_total, 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            x,
            doc.y,
            { width: anchoTabla, align: 'right' },
          );
      }
      doc.end();
    });
  }

  private dibujarLogoSimple(
    doc: PDFKit.PDFDocument,
    x: number,
    y: number,
    ancho: number,
  ) {
    try {
      if (!fs.existsSync(this.rutaLogoSimple)) return;
      const buffer = fs.readFileSync(this.rutaLogoSimple);

      const instancia = doc as unknown as {
        openImage: (src: Buffer | string) => ImagenAbierta;
      };
      const imagen = instancia.openImage(buffer);
      const alto = (imagen.height / imagen.width) * ancho;

      doc.save();
      doc.image(buffer, x, y, { width: ancho, height: alto });
      doc.restore();
    } catch {
      // Ignoramos errores de imagen para que el reporte no falle.
    }
  }

  private dibujarMarcaDeAgua(doc: PDFKit.PDFDocument) {
    try {
      if (!fs.existsSync(this.rutaLogoGadlp)) return;

      const buffer = fs.readFileSync(this.rutaLogoGadlp);
      const instancia = doc as unknown as {
        openImage: (src: Buffer | string) => ImagenAbierta;
      };
      const imagen = instancia.openImage(buffer);

      const anchoMarca = 320;
      const altoMarca = anchoMarca * (imagen.height / imagen.width);
      const xMarca = (doc.page.width - anchoMarca) / 2;
      const yMarca = (doc.page.height - altoMarca) / 2;

      doc.save();
      doc.opacity(0.06);
      doc.image(buffer, xMarca, yMarca, { width: anchoMarca });
      doc.restore();
    } catch {
      // La marca de agua es decorativa; no debe bloquear la exportación.
    }
  }

  private aplicarMarcaDeAguaEnTodasLasPaginas(doc: PDFKit.PDFDocument) {
    const rango = doc.bufferedPageRange();
    for (
      let indice = rango.start;
      indice < rango.start + rango.count;
      indice += 1
    ) {
      doc.switchToPage(indice);
      this.dibujarMarcaDeAgua(doc);
    }
  }
}
