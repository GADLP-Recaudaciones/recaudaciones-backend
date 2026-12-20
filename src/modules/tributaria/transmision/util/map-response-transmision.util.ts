import { Transmision } from '../entities/transmision.entity';
import { TransmisionResponse } from '../interface/transmision-response.interface';

/**
 * Módulo: Tributaria - Transmisión
 * Archivo: map-response-transmision.util.ts
 * Descripción:
 * Convierte una entidad Transmision a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(entidad: Transmision): TransmisionResponse {
  const tramite = entidad.tramite;

  // ✅ CAMBIO: el titular ahora vive en tramite.personas (tramite_persona),
  // no en tramite.persona_natural / tramite.persona_juridica.
  const titular =
    tramite?.personas?.find(
      (p) => p.titular && p.estado === 'ACTIVO' && !p.deleted_at,
    ) ?? null;

  const personaNatural = titular?.persona_natural ?? null;
  const personaJuridica = titular?.persona_juridica ?? null;

  const nombreNatural = personaNatural
    ? [
        personaNatural.nombres,
        personaNatural.apellido_paterno,
        personaNatural.apellido_materno,
      ]
        .filter(Boolean)
        .join(' ')
    : null;

  return {
    id: entidad.id,
    tramite_id: entidad.tramite_id,
    subtipo_tramite_id: entidad.subtipo_tramite_id,
    subtipo_tramite_nombre: entidad.subtipo_tramite?.nombre ?? null,
    inmueble_id: entidad.inmueble_id,
    mueble_id: entidad.mueble_id,
    fecha_hecho_generador: entidad.fecha_hecho_generador,
    fecha_liquidacion: entidad.fecha_liquidacion,
    superficie_trans: entidad.superficie_trans,
    base_imponible_doc: entidad.base_imponible_doc,
    base_imponible_dec: entidad.base_imponible_dec,
    ufv_actual: entidad.ufv_actual,
    ufv_hecho_generador: entidad.ufv_hecho_generador,
    estado_transmision: entidad.estado_transmision,
    archivo_pdf: entidad.archivo_pdf ?? null,
    observaciones: entidad.observaciones,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
    fecha_creacion: entidad.createdAt ?? null,
    fecha_actualizacion: entidad.updatedAt ?? null,
    tipo_tramite_id: tramite?.tipo_tramite_id ?? null,
    nro_tramite: tramite?.nro_tramite ?? null,
    fecha_ingreso: tramite?.fecha_ingreso ?? null,

    // ✅ CAMBIO: estos campos ahora se resuelven desde el titular
    // registrado en tramite_persona (titular = true).
    persona_natural_id: titular?.persona_natural_id ?? null,
    persona_juridica_id: titular?.persona_juridica_id ?? null,
    persona_nombre: nombreNatural || personaJuridica?.razon_social || null,
    persona_documento: personaNatural
      ? `${personaNatural.tipo_documento} ${personaNatural.numero_documento}${personaNatural.complemento ? `-${personaNatural.complemento}` : ''}`
      : personaJuridica?.nit
        ? `NIT ${personaJuridica.nit}`
        : null,

    tipo_tramite_nombre: tramite?.tipo_tramite?.nombre ?? null,
    estado_tramite: tramite?.estado_tramite ?? 'SOLICITUD',
    bien_descripcion: entidad.inmueble
      ? [
          `Inmueble ${entidad.inmueble.numero_inmueble}`,
          entidad.inmueble.direccion,
          entidad.inmueble.codigo_catastral
            ? `Catastro ${entidad.inmueble.codigo_catastral}`
            : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : entidad.mueble
        ? [
            `Mueble ${entidad.mueble.numero_mueble}`,
            entidad.mueble.descripcion,
            entidad.mueble.placa,
            entidad.mueble.matricula,
          ]
            .filter(Boolean)
            .join(' · ')
        : null,
    inmueble_datos: entidad.inmueble
      ? {
          numero_inmueble: entidad.inmueble.numero_inmueble,
          municipio_id: entidad.inmueble.municipio_id ?? null,
          municipio_nombre: entidad.inmueble.municipio?.nombre ?? null,
          provincia_id: entidad.inmueble.municipio?.provincia_id ?? null,
          provincia_nombre:
            entidad.inmueble.municipio?.provincia?.nombre ?? null,
          codigo_catastral: entidad.inmueble.codigo_catastral,
          folio_real: entidad.inmueble.folio_real,
          direccion: entidad.inmueble.direccion,
          latitud: entidad.inmueble.latitud,
          longitud: entidad.inmueble.longitud,
          superficie_transferida: entidad.inmueble.superficie_transferida,
          localidad: entidad.inmueble.localidad,
          zona: entidad.inmueble.zona,
          superficie_total: entidad.inmueble.superficie_total,
          tipo_inmueble: entidad.inmueble.tipo_inmueble,
          valor_catastral: entidad.inmueble.valor_catastral,
          unidad_medida: entidad.inmueble.unidad_medida,
          ambito: entidad.inmueble.ambito,
          gestion_catastro: entidad.inmueble.gestion_catastro,
        }
      : null,
    mueble_datos: entidad.mueble
      ? {
          numero_mueble: entidad.mueble.numero_mueble,
          tipo_bien: entidad.mueble.tipo_bien,
          descripcion: entidad.mueble.descripcion,
          matricula: entidad.mueble.matricula,
          marca: entidad.mueble.marca,
          modelo: entidad.mueble.modelo,
          anio: entidad.mueble.anio,
          placa: entidad.mueble.placa,
          valor: entidad.mueble.valor,
          detalle: entidad.mueble.detalle,
          eslora: entidad.mueble.eslora,
          material_construccion: entidad.mueble.material_construccion,
          potencia_motor: entidad.mueble.potencia_motor,
          cilindrada: entidad.mueble.cilindrada,
          procedencia: entidad.mueble.procedencia,
        }
      : null,
  };
}
