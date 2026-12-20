export interface ArancelGeneralResponse {
  id: string;
  unidad_ejecutora_id: string;

  unidad_ejecutora: {
    nombre: string;
    codigo: string;
    tipo_arancel: {
      codigo: string;
      nombre: string;
      tipo: string;
      grupo: string;
    };
  };

  nombre: string;
  descripcion: string | null;
  estado: string;
  codigo: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface ArancelGeneralMessageResponse {
  message: string;
}
