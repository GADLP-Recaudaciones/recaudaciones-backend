export interface SucursalResponse {
  id: string;
  nombre: string;
  descripcion: string | null;
  direccion: string | null;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface SucursalMessageResponse {
  message: string;
}