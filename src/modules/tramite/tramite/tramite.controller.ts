/**
 * Módulo: Trámites
 * Archivo: tramite.controller.ts
 * Descripción:
 * Controlador encargado de exponer los endpoints para el registro,
 * consulta, actualización y cambio de estado de los trámites.
 *
 * Desarrollado por: Missael Apaza - Fecha: 12/11/2026
 */

import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiOkResponse,
} from '@nestjs/swagger';

import { TramiteService } from './tramite.service';
import { CreateTramiteDto } from './dto/create-tramite.dto';
import { UpdateTramiteDto } from './dto/update-tramite.dto';
import { QueryTramiteDto } from './dto/query-tramite.dto';
import { ActualizarProgresoTramiteDto } from './dto/actualizar-progreso-tramite.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { ActualizarTramiteCompletoDto } from './dto/actualizar-tramite-completo.dto';

@ApiTags('Tramite / Trámites')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tramites')
export class TramiteController {
  constructor(private readonly tramiteService: TramiteService) {}

  /**
   * POST /tramites
   * Registra un nuevo trámite.
   */
  @Post()
  @ApiOperation({
    summary: 'Iniciar atención VUT',
    description:
      'Registra en una transacción el trámite principal con su número correlativo y el ingreso VUT asociado al servicio arancelario seleccionado.',
  })
  @ApiResponse({
    status: 201,
    description: 'Trámite registrado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos o solicitante incorrecto.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflicto al generar el número de trámite.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al registrar el trámite.',
  })
  crear(@Body() dto: CreateTramiteDto, @IdUsuarioAutenticado() userId: string) {
    return this.tramiteService.crear(dto, userId);
  }

  /**
   * GET /tramites
   * Lista los trámites con filtros, búsqueda y paginación.
   */
  @Get()
  @ApiOperation({
    summary: 'Listar trámites',
    description:
      'Permite consultar trámites mediante filtros, búsqueda, ordenamiento y paginación.',
  })
  @ApiOkResponse({
    description: 'Listado de trámites obtenido correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al obtener los trámites.',
  })
  listar(@Query() query: QueryTramiteDto) {
    return this.tramiteService.listar(query);
  }

  /**
   * GET /tramites/:id
   * Obtiene un trámite por su identificador.
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener trámite por ID',
    description: 'Busca un trámite mediante su identificador único.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del trámite.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Trámite encontrado correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Trámite no encontrado.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al buscar el trámite.',
  })
  buscarPorId(@Param('id') id: string) {
    return this.tramiteService.buscarPorId(id);
  }

  @Get(':id/atencion')
  @ApiOperation({
    summary: 'Consultar expediente de atención VUT',
    description:
      'Obtiene el ingreso VUT y los requisitos configurados para el servicio del expediente.',
  })
  @ApiParam({ name: 'id', description: 'Identificador UUID del trámite.' })
  @ApiOkResponse({
    description: 'Detalle del expediente VUT obtenido correctamente.',
  })
  obtenerAtencionVut(
    @Param('id') id: string,
    @Query('ingreso_id') ingresoId?: string,
  ) {
    return this.tramiteService.obtenerAtencionVut(id, ingresoId);
  }

  /**
   * GET /tramites/:id/atenciones
   * Lista todas las atenciones del trámite con su liquidación, detalles y pagos.
   * Se usa para el acordeón del resumen del expediente.
   */
  @Get(':id/atenciones')
  @ApiOperation({
    summary: 'Listar atenciones de un trámite',
    description:
      'Devuelve todas las atenciones (ingresos) del trámite, cada una con su liquidación, detalles y los pagos asociados por rango temporal.',
  })
  @ApiParam({ name: 'id', description: 'Identificador UUID del trámite.' })
  @ApiOkResponse({
    description: 'Atenciones del trámite obtenidas correctamente.',
  })
  @ApiResponse({ status: 404, description: 'Trámite no encontrado.' })
  obtenerAtencionesVut(@Param('id') id: string) {
    return this.tramiteService.obtenerAtencionesVut(id);
  }

  @Get(':id/edicion')
  obtenerParaEdicionSolicitud(@Param('id', ParseUUIDPipe) id: string) {
    return this.tramiteService.obtenerParaEdicion(id);
  }

  /**
   * GET /numero/:nroTramite
   * Obtiene el tramite a traves del número de tramite
   */
  @Get('numero/:nroTramite')
  @ApiOperation({
    summary: 'Buscar trámite por número',
    description: 'Obtiene un trámite mediante su número correlativo completo.',
  })
  @ApiParam({
    name: 'nroTramite',
    description: 'Número único del trámite.',
    example: '2026-000001',
  })
  @ApiResponse({
    status: 200,
    description: 'Trámite encontrado correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontró el trámite.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  buscarPorNumero(@Param('nroTramite') nroTramite: string) {
    return this.tramiteService.buscarPorNumero(nroTramite);
  }

  /**
   * PATCH /tramites/:id
   * Actualiza los datos de un trámite.
   */
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar trámite',
    description: 'Modifica parcialmente los datos de un trámite existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del trámite.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Trámite actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de actualización inválidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Trámite no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflicto con los datos del trámite.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al actualizar el trámite.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateTramiteDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tramiteService.actualizar(id, dto, userId);
  }

  @Patch(':id/progreso')
  @ApiOperation({ summary: 'Avanzar el trámite dentro del wizard VUT.' })
  actualizarProgreso(
    @Param('id') id: string,
    @Body() dto: ActualizarProgresoTramiteDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tramiteService.actualizarProgreso(
      id,
      dto.estado_tramite,
      userId,
    );
  }

  /**
   * PATCH /tramites/:id/estado
   * Cambia el estado de un trámite.
   */
  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado del trámite',
    description: 'Alterna el estado del trámite entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del trámite.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado del trámite actualizado correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Trámite no encontrado.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al cambiar el estado.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tramiteService.cambiarEstado(id, userId);
  }

  @Patch(':id/solicitud')
  actualizarSolicitud(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarTramiteCompletoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tramiteService.actualizarCompleto(id, dto, userId);
  }
}
