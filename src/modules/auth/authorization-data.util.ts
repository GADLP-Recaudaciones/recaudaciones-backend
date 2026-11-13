import type {
  ModuloPermisoResponse,
  PermisoAsignadoResponse,
  RolModulosPermisosResponse,
} from '../seguridad/rol-modulo-permiso/interface/rol-modulo-permiso-response.interface';

export interface RolLogin {
  id: string;
  codigo: string;
  descripcion: string;
}

interface AsignacionLogin {
  rol_id: string;
  modulo: {
    id: string;
    nombre: string;
    codigo: string;
    ruta: string;
  };
  permiso: PermisoAsignadoResponse;
}

export interface DatosAutorizacionLogin {
  roles: RolModulosPermisosResponse[];
  permisos: string[];
  modulos: ModuloPermisoResponse[];
}

export function construirDatosAutorizacion(
  roles: RolLogin[],
  asignaciones: AsignacionLogin[],
): DatosAutorizacionLogin {
  const rolesDetalle = roles.map((rol) => {
    const modulosMap = new Map<string, ModuloPermisoResponse>();

    for (const asignacion of asignaciones) {
      if (asignacion.rol_id !== rol.id) continue;

      let modulo = modulosMap.get(asignacion.modulo.id);
      if (!modulo) {
        modulo = { ...asignacion.modulo, permisos: [] };
        modulosMap.set(modulo.id, modulo);
      }

      if (
        !modulo.permisos.some((permiso) => permiso.id === asignacion.permiso.id)
      ) {
        modulo.permisos.push(asignacion.permiso);
      }
    }

    return {
      rol,
      modulos: [...modulosMap.values()],
    };
  });

  const modulosMap = new Map<string, ModuloPermisoResponse>();
  const permisos = new Set<string>();

  for (const rol of rolesDetalle) {
    for (const modulo of rol.modulos) {
      let moduloEfectivo = modulosMap.get(modulo.id);
      if (!moduloEfectivo) {
        moduloEfectivo = { ...modulo, permisos: [] };
        modulosMap.set(modulo.id, moduloEfectivo);
      }

      for (const permiso of modulo.permisos) {
        permisos.add(permiso.codigo);
        if (!moduloEfectivo.permisos.some((item) => item.id === permiso.id)) {
          moduloEfectivo.permisos.push(permiso);
        }
      }
    }
  }

  return {
    roles: rolesDetalle,
    permisos: [...permisos].sort(),
    modulos: [...modulosMap.values()],
  };
}
