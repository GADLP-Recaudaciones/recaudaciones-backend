export interface ArancelGeneralDetalleResponse {
  id: string;
  nombre: string;
  descripcion: string | null;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;

  detalles: {
    id: string;
    nro_arancel: string;
    grupo: string;
    descripcion: string;
    monto_variable: boolean;
    estado: string;

    unidad_ejecutora: {
      id: string;
      nombre: string;
      codigo: string;
      estado: string;

      unidad_organizacional: {
        id: string;
        nombre: string;
      };

      tipo_arancel: {
        id: string;
        codigo: string;
        nombre: string;
        tipo: string;
        grupo: string;
        estado: string;
      };
    };
  }[];
}
