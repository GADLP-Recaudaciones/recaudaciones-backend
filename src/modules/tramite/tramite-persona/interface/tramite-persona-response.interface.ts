export interface TramitePersonaResponse {
  id: string;
  tramite_id: string;

  persona_natural_id: string | null;
  persona_juridica_id: string | null;

  tipo_persona: 'NATURAL' | 'JURIDICA' | null;
  persona: string | null;

  titular: boolean;
  observacion: string | null;
  estado: string;

  // Auditoría (UUIDs responsables)
  user_created: string | null;
  user_update: string | null;
  user_delete: string | null;
}

export interface TramitePersonaMessageResponse {
  message: string;
}

export interface TramitePersonaTitularResponse {
  tramite_id: string;
  titular: TramitePersonaResponse | null;
}

export interface TramitePersonaResumenResponse {
  tramite_id: string;
  titular: TramitePersonaResponse | null;
  solicitantes: TramitePersonaResponse[];
  representantes: TramitePersonaResponse[];
  total_personas: number;
}

export interface TramitePersonaValidacionResponse {
  tramite_id: string;
  ok: boolean;
  faltantes: ('TITULAR')[];
}