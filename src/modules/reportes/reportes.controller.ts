import { BadRequestException, Controller, ForbiddenException, Get, Param, Query, Req, StreamableFile, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { QueryReportesDto } from './dto/query-reportes.dto';
import { ReportesService } from './reportes.service';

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
  @ApiOperation({ summary: 'Listar cuentas bancarias activas para filtrar reportes' })
  listarCuentasBancarias() {
    return this.reportesService.listarCuentasBancarias();
  }

  @Get('aranceles-detalle')
  @ApiOperation({ summary: 'Listar aranceles detallados activos para filtrar reportes' })
  listarArancelesDetalle() {
    return this.reportesService.listarArancelesDetalle();
  }

  @Get('usuarios-filtro')
  @ApiOperation({ summary: 'Listar usuarios disponibles para filtrar reportes (solo administrador)' })
  listarUsuariosFiltro(@Req() solicitud: SolicitudConUsuario) {
    this.exigirAdministrador(solicitud);
    return this.reportesService.listarUsuariosFiltro();
  }

  @Get(':modulo')
  @ApiOperation({ summary: 'Consultar vista previa de reporte tributario o de trámites aranceles' })
  listar(@Param('modulo') modulo: string, @Query() filtros: QueryReportesDto, @Req() solicitud: SolicitudConUsuario) {
    this.validarFiltroUsuario(filtros, solicitud);
    return this.reportesService.listar(this.validarModulo(modulo), filtros);
  }

  @Get(':modulo/exportar/:formato')
  @ApiOperation({ summary: 'Generar PDF o Excel de un reporte desde el backend' })
  async exportar(
    @Param('modulo') modulo: string,
    @Param('formato') formato: string,
    @Query() filtros: QueryReportesDto,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    this.validarFiltroUsuario(filtros, solicitud);
    if (formato !== 'excel' && formato !== 'pdf') throw new BadRequestException('Formato de reporte no válido.');
    const archivo = await this.reportesService.generar(this.validarModulo(modulo), formato, filtros);
    const type = formato === 'excel'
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
    return roles.some((rol) => ['ADMINISTRADOR', 'ADMIN', 'SUPER_ADMIN'].includes(rol.trim().toUpperCase()));
  }

  private exigirAdministrador(solicitud: SolicitudConUsuario): void {
    if (!this.esAdministrador(solicitud)) {
      throw new ForbiddenException('Solo un administrador puede consultar usuarios para filtrar reportes.');
    }
  }

  private validarFiltroUsuario(filtros: QueryReportesDto, solicitud: SolicitudConUsuario): void {
    if (filtros.usuario_id) this.exigirAdministrador(solicitud);
  }
}
