export interface ArancelGeneralResponse {
  id: string;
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
