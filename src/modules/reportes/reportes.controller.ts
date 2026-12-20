import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Query,
  Req,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { QueryReportesDto } from './dto/query-reportes.dto';
import { ReportesService } from './reportes.service';
import { IdUsuarioAutenticado } from '../auth/decorators/id-usuario-autenticado.decorator';

interface SolicitudConUsuario {
  user?: { roles?: string[] };
}

@ApiTags('Reportes')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Get('cuentas-bancarias')
  @ApiOperation({
    summary: 'Listar cuentas bancarias activas para filtrar reportes',
  })
  listarCuentasBancarias(
    @IdUsuarioAutenticado() usuarioId: string,
    @Req() solicitud: SolicitudConUsuario,
    @Query('rol_activo') rolActivo?: string,
    @Query('modulo') modulo?: string,
  ) {
    const rolesDelToken = (solicitud.user?.roles ?? []).map((r) =>
      r.trim().toUpperCase(),
    );
    const rolesAdmin = ['ADMINISTRADOR', 'ADMIN', 'SUPER_ADMIN'];
    const rolActivoValido =
      rolActivo && rolesDelToken.includes(rolActivo.trim().toUpperCase())
        ? rolActivo.trim().toUpperCase()
        : null;
    const esAdmin = rolActivoValido
      ? rolesAdmin.includes(rolActivoValido)
      : rolesDelToken.some((r) => rolesAdmin.includes(r));
    const moduloReporte = this.validarModulo(modulo ?? 'tramite-aranceles');
    if (esAdmin) {
      return this.reportesService.listarCuentasBancariasPorModulo(moduloReporte);
    }
    return this.reportesService.listarCuentasBancariasPorUsuario(
      usuarioId,
      moduloReporte,
    );
  }

  @Get('aranceles-detalle')
  @ApiOperation({
    summary: 'Listar aranceles detallados activos para filtrar reportes',
  })
  listarArancelesDetalle() {
    return this.reportesService.listarArancelesDetalle();
  }

  @Get('usuarios-filtro')
  @ApiOperation({
    summary:
      'Listar usuarios disponibles para filtrar reportes (solo administrador)',
  })
  listarUsuariosFiltro(
    @IdUsuarioAutenticado() _usuarioId: string,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    this.exigirAdministrador(solicitud);
    return this.reportesService.listarUsuariosFiltro();
  }

  @Get(':modulo')
  @ApiOperation({
    summary:
      'Consultar vista previa de reporte tributario o de trámites aranceles',
  })
  listar(
    @Param('modulo') modulo: string,
    @Query() filtros: QueryReportesDto,
    @IdUsuarioAutenticado() usuarioId: string,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    const filtrosSeguros = this.aplicarFiltroUsuario(
      filtros,
      usuarioId,
      solicitud,
    );
    return this.reportesService.listar(
      this.validarModulo(modulo),
      filtrosSeguros,
    );
  }

  @Get(':modulo/exportar/:formato')
  @ApiOperation({
    summary: 'Generar PDF o Excel de un reporte desde el backend',
  })
  async exportar(
    @Param('modulo') modulo: string,
    @Param('formato') formato: string,
    @Query() filtros: QueryReportesDto,
    @IdUsuarioAutenticado() usuarioId: string,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    if (formato !== 'excel' && formato !== 'pdf')
      throw new BadRequestException('Formato de reporte no válido.');
    const filtrosSeguros = this.aplicarFiltroUsuario(
      filtros,
      usuarioId,
      solicitud,
    );
    const archivo = await this.reportesService.generar(
      this.validarModulo(modulo),
      formato,
      filtrosSeguros,
    );
    const type =
      formato === 'excel'
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : 'application/pdf';
    return new StreamableFile(archivo.buffer, {
      type,
      disposition: `attachment; filename="${archivo.filename}"`,
    });
  }

  private validarModulo(modulo: string): 'tributaria' | 'tramite-aranceles' {
    if (modulo !== 'tributaria' && modulo !== 'tramite-aranceles') {
      throw new BadRequestException('El tipo de reporte solicitado no existe.');
    }
    return modulo;
  }

  private esAdministrador(solicitud: SolicitudConUsuario): boolean {
    const roles = solicitud.user?.roles ?? [];
    return roles.some((rol) =>
      ['ADMINISTRADOR', 'ADMIN', 'SUPER_ADMIN'].includes(
        rol.trim().toUpperCase(),
      ),
    );
  }

  private exigirAdministrador(solicitud: SolicitudConUsuario): void {
    if (!this.esAdministrador(solicitud)) {
      throw new ForbiddenException(
        'Solo un administrador puede consultar usuarios para filtrar reportes.',
      );
    }
  }

  /**
   * Fuerza el `usuario_id` según el rol del usuario autenticado:
   *  - No-admin → `usuario_id = id del token` (ignora lo que venga del frontend).
   *  - Admin    → respeta `filtros.usuario_id` (vacío = todos los usuarios).
   */
  private aplicarFiltroUsuario(
    filtros: QueryReportesDto,
    usuarioId: string,
    solicitud: SolicitudConUsuario,
  ): QueryReportesDto {
    const rolesDelToken = (solicitud.user?.roles ?? []).map((r) =>
      r.trim().toUpperCase(),
    );

    // ¿Qué rol usar para decidir? Si el frontend mandó `rol_activo` y ese
    // rol ESTÁ entre los roles reales del token, lo usamos. Si no, caemos
    // al comportamiento "admin si tiene cualquier rol admin".
    const rolActivoValido =
      filtros.rol_activo &&
      rolesDelToken.includes(filtros.rol_activo.trim().toUpperCase())
        ? filtros.rol_activo.trim().toUpperCase()
        : null;

    const rolesAdmin = ['ADMINISTRADOR', 'ADMIN', 'SUPER_ADMIN'];

    const esAdmin = rolActivoValido
      ? rolesAdmin.includes(rolActivoValido)
      : rolesDelToken.some((r) => rolesAdmin.includes(r));

    if (!esAdmin) {
      // No-admin → solo ve lo suyo, sin importar lo que mande el frontend
      filtros.usuario_id = usuarioId;
    } else if (!filtros.usuario_id) {
      // Admin sin selección = todos
      filtros.usuario_id = undefined;
    }

    // Limpiamos el rol del query para que no llegue al SQL
    delete filtros.rol_activo;
    return filtros;
  }
}
