import { Tramite } from '../entities/tramite.entity';
import { TramiteResponse } from '../interface/tramite-response.interface';

export function mapearRespuesta(tramite: Tramite): TramiteResponse {
  return {
    id: tramite.id,
    nro_tramite: tramite.nro_tramite,
    gestion: tramite.gestion,
    correlativo: tramite.correlativo,
    tipo_tramite_id: tramite.tipo_tramite_id,
    arancel_det_id: tramite.arancel_det_id ?? null,
    solicitante_natural_id: tramite.solicitante_natural_id ?? null,
    solicitante_juridica_id: tramite.solicitante_juridica_id ?? null,
    cod_ci: tramite.cod_ci ?? null,
    nombre_solicitante: tramite.nombre_solicitante,
    direccion: tramite.direccion ?? null,
    telefono: tramite.telefono ?? null,
    estado_tramite: tramite.estado_tramite,
    fecha_ingreso: tramite.fecha_ingreso,
    fecha_cierre: tramite.fecha_cierre ?? null,
    observaciones: tramite.observaciones ?? null,
    tramite_padre_id: tramite.tramite_padre_id ?? null,
    estado: tramite.estado,
    responsable_creacion: tramite.usuario_creador?.username ?? null,
    responsable_actualizacion: tramite.usuario_actualizador?.username ?? null,
  };
}
