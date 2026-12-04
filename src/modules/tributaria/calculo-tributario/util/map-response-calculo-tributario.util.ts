import { CalculoTributario } from '../entities/calculo-tributario.entity';
import { CalculoTributarioResponse } from '../interface/calculo-tributario-response.interface';

/**
 * Módulo: Tributaria - Cálculo Tributario
 * Archivo: map-response-calculo-tributario.util.ts
 * Descripción:
 * Convierte una entidad CalculoTributario a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(
  entidad: CalculoTributario,
): CalculoTributarioResponse {
  const transmision = entidad.transmision;
  const tramite = transmision?.tramite;
  const personaNatural = tramite?.persona_natural;
  const nombreNatural = personaNatural
    ? [personaNatural.nombres, personaNatural.apellido_paterno, personaNatural.apellido_materno]
        .filter(Boolean)
        .join(' ')
    : null;
  return {
    id: entidad.id,
    transmision_id: entidad.transmision_id,
    nro_tramite: tramite?.nro_tramite ?? null,
    persona_nombre: nombreNatural || tramite?.persona_juridica?.razon_social || null,
    tipo_tramite_nombre: tramite?.tipo_tramite?.nombre ?? null,
    subtipo_tramite_nombre: transmision?.subtipo_tramite?.nombre ?? null,
    alicuota_id: entidad.alicuota_id,
    subtipo_tramite_id: entidad.subtipo_tramite_id,
    usuario_id: entidad.usuario_id,
    version_formula: entidad.version_formula,
    parametros_aplicados: entidad.parametros_aplicados,
    base_imponible: entidad.base_imponible,
    alicuota_aplicada: entidad.alicuota_aplicada,
    tributo_omitido: entidad.tributo_omitido,
    interes_aplicado: entidad.interes_aplicado,
    intereses: entidad.intereses,
    multa: entidad.multa,
    exencion: entidad.exencion,
    pago_a_cuenta: entidad.pago_a_cuenta,
    deuda_tributaria: entidad.deuda_tributaria,
    total_pagar: entidad.total_pagar,
    dias_mora: entidad.dias_mora,
    fecha_limite_pago: entidad.fecha_limite_pago,
    fecha_calculo: entidad.fecha_calculo,
    vigente: entidad.vigente,
    estado: entidad.estado,
    puede_pagar: entidad.vigente && entidad.estado === 'ACTIVO',
    recargos_pendientes: entidad.parametros_aplicados?.recargos_pendientes === true,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}
