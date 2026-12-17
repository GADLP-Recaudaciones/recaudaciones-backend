export interface VerificacionFormularioResponse {
  mensaje: 'VERIFICADO';
  tipoFormulario: 'FORMULARIO 01' | 'FORMULARIO 02';
  titulo: string;
  fechaLiquidacion: string | null;
  numeroTramite: string;
  beneficiario: string;
  ci: string;
  telefono: string;
}
