import { construirDatosAutorizacion } from './authorization-data.util';

describe('construirDatosAutorizacion', () => {
  it('groups assigned permissions by role and module and returns effective permissions', () => {
    const roles = [
      {
        id: 'admin-id',
        codigo: 'ADMINISTRADOR',
        descripcion: 'Administración',
      },
      { id: 'consulta-id', codigo: 'CONSULTA', descripcion: 'Consulta' },
    ];
    const modulo = {
      id: 'usuarios-id',
      nombre: 'Usuarios',
      codigo: 'USUARIOS',
      ruta: '/seguridad/usuarios',
    };
    const verUsuarios = {
      id: 'ver-id',
      codigo: 'USUARIO_VER',
      descripcion: 'Consultar usuarios.',
    };

    const resultado = construirDatosAutorizacion(roles, [
      { rol_id: 'admin-id', modulo, permiso: verUsuarios },
      {
        rol_id: 'admin-id',
        modulo,
        permiso: {
          id: 'crear-id',
          codigo: 'USUARIO_CREAR',
          descripcion: 'Registrar usuarios.',
        },
      },
      { rol_id: 'consulta-id', modulo, permiso: verUsuarios },
    ]);

    expect(resultado.permisos).toEqual(['USUARIO_CREAR', 'USUARIO_VER']);
    expect(resultado.modulos).toHaveLength(1);
    expect(resultado.modulos[0].permisos).toHaveLength(2);
    expect(resultado.roles).toHaveLength(2);
    expect(resultado.roles[1].modulos[0].permisos).toEqual([verUsuarios]);
  });

  it('returns no roles or permissions when the user has no active role assignments', () => {
    expect(construirDatosAutorizacion([], [])).toEqual({
      roles: [],
      permisos: [],
      modulos: [],
    });
  });
});
