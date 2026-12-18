/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-detalle.controller.ts
 * Descripción:
 * Controlador encargado de exponer los endpoints para el registro,
 * consulta, actualización y cambio de estado de los detalles de arancel,
 * incluyendo la administración de sus relaciones jerárquicas.
 *
 * Desarrollado por: Missael Apaza
 * Fecha: 19/11/2026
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
  ApiQuery,
} from '@nestjs/swagger';

import { ArancelDetalleService } from './arancel-detalle.service';

import { CreateArancelDetalleDto } from './dto/create-arancel-detalle.dto';
import { UpdateArancelDetalleDto } from './dto/update-arancel-detalle.dto';
import { QueryArancelDetalleDto } from './dto/query-arancel-detalle.dto';
import { CreateArancelDetalleRelacionDto } from './dto/create-arancel-detalle-relacion-dto';

import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Arancel / Arancel Detalle')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-detalle')
export class ArancelDetalleController {
  constructor(private readonly arancelDetalleService: ArancelDetalleService) {}

  /**
   * Registrar un nuevo detalle de arancel.
   * POST /arancel-detalle
   */
  @Post()
  @ApiOperation({
    summary: 'Registrar detalle de arancel',
    description:
      'Registra un nuevo detalle de arancel asociado a un arancel general y una unidad ejecutora.',
  })
  @ApiResponse({
    status: 201,
    description: 'Detalle de arancel registrado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 409,
    description:
      'Ya existe un detalle de arancel con los datos proporcionados.',
  })
  crear(
    @Body() dto: CreateArancelDetalleDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelDetalleService.crear(dto, userId);
  }

  /**
   * Listar detalles de arancel.
   * GET /arancel-detalle
   */
  @Get()
  @ApiOperation({
    summary: 'Listar detalles de arancel',
    description:
      'Permite buscar, filtrar, ordenar y paginar los registros de detalles de arancel.',
  })
  @ApiOkResponse({
    description: 'Listado de detalles de arancel obtenido correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros de consulta inválidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  listar(@Query() query: QueryArancelDetalleDto) {
    return this.arancelDetalleService.listar(query);
  }

  @Get('valores')
  @ApiOperation({
    summary: 'Listar aranceles de grupo VALORES con tarifa vigente.',
    description:
      'Obtiene los conceptos pertenecientes al grupo VALORES que cuentan con una tarifa vigente. Permite filtrar por nombre o descripción.',
  })
  @ApiQuery({
    name: 'busqueda',
    required: false,
    description: 'Texto para buscar conceptos de valores.',
    example: 'certificado',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de conceptos de valores obtenido correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  listarValores(@Query('busqueda') busqueda?: string) {
    return this.arancelDetalleService.listarConceptosValoresVigentes(busqueda);
  }

  @Get('preview-nro/:arancelGeneralId')
  @ApiOperation({
    summary: 'Previsualizar el próximo nro_arancel para un arancel general',
  })
  @ApiParam({
    name: 'arancelGeneralId',
    description: 'UUID del arancel general',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Próximo nro_arancel sugerido',
    schema: {
      type: 'object',
      properties: {
        nro_arancel: { type: 'string', example: 'NG-1-00001' },
      },
    },
  })
  async previewNroArancel(
    @Param('arancelGeneralId', ParseUUIDPipe) arancelGeneralId: string,
  ) {
    return this.arancelDetalleService.previewNroArancel(arancelGeneralId);
  }

  /**
   * Obtener detalle de arancel por ID.
   * GET /arancel-detalle/:id
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener detalle de arancel por ID',
    description:
      'Obtiene un detalle de arancel mediante su identificador único, incluyendo requisitos, tarifas y relaciones jerárquicas.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalle de arancel obtenido correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  obtenerPorId(@Param('id') id: string) {
    return this.arancelDetalleService.findById(id);
  }

  /**
   * Actualizar detalle de arancel.
   * PATCH /arancel-detalle/:id
   */
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar detalle de arancel',
    description: 'Modifica los datos de un detalle de arancel existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalle de arancel actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de actualización inválidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'No se puede actualizar el registro o existe duplicidad.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateArancelDetalleDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelDetalleService.actualizar(id, dto, userId);
  }

  /**
   * Cambiar estado del detalle de arancel.
   * PATCH /arancel-detalle/:id/estado
   */
  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado del detalle de arancel',
    description: 'Alterna el estado del registro entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado actualizado correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'No se puede activar el registro por duplicidad.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelDetalleService.cambiarEstado(id, userId);
  }

  // ============================================================
  // RELACIONES JERÁRQUICAS DE ARANCELES
  // ============================================================

  /**
   * Registrar relación entre aranceles.
   * POST /arancel-detalle/relaciones
   */
  @Post('relaciones')
  @ApiOperation({
    summary: 'Registrar relación entre aranceles',
    description:
      'Registra una relación jerárquica entre un arancel padre y un arancel hijo. Valida que ambos existan, estén activos y que no se generen dependencias circulares.',
  })
  @ApiResponse({
    status: 201,
    description: 'Relación entre aranceles registrada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description:
      'Los aranceles no pueden relacionarse consigo mismos o se genera un ciclo.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Arancel padre o hijo no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'La relación ya existe.',
  })
  crearRelacion(
    @Body() dto: CreateArancelDetalleRelacionDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelDetalleService.crearRelacion(dto, userId);
  }

  /**
   * Obtener hijos de un arancel padre.
   * GET /arancel-detalle/:padreId/hijos
   */
  @Get(':padreId/hijos')
  @ApiOperation({
    summary: 'Obtener hijos de un arancel',
    description:
      'Obtiene todos los aranceles hijos activos asociados a un arancel padre. Permite filtrar por tipo de relación y verificar su disponibilidad en un trámite.',
  })
  @ApiParam({
    name: 'padreId',
    description: 'Identificador UUID del arancel padre.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de aranceles hijos obtenido correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Arancel padre no encontrado.',
  })
  @ApiQuery({
    name: 'tipoRelacion',
    required: false,
    description:
      'Filtra por tipo de relación. Acepta uno o varios separados por coma o repetidos en la query.',
    example: 'OPCIONAL,SECUNDARIO',
  })
  @ApiQuery({
    name: 'tramiteId',
    required: false,
    description:
      'Identificador del trámite para verificar si los aranceles hijos ya fueron utilizados.',
  })
  obtenerHijosPorPadre(
    @Param('padreId') padreId: string,
    @Query('tipoRelacion') tipoRelacion?: string | string[],
    @Query('tramiteId') tramiteId?: string,
  ) {
    return this.arancelDetalleService.obtenerHijosPorPadre(
      padreId,
      tipoRelacion,
      tramiteId,
    );
  }

  /**
   * Obtener padres de un arancel hijo.
   * GET /arancel-detalle/:hijoId/padres
   */
  @Get(':hijoId/padres')
  @ApiOperation({
    summary: 'Obtener padres de un arancel',
    description:
      'Obtiene todos los aranceles padres activos asociados a un arancel hijo. Permite filtrar por tipo de relación.',
  })
  @ApiParam({
    name: 'hijoId',
    description: 'Identificador UUID del arancel hijo.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de aranceles padres obtenido correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Arancel hijo no encontrado.',
  })
  obtenerPadresPorHijo(
    @Param('hijoId') hijoId: string,
    @Query('tipoRelacion') tipoRelacion?: string,
  ) {
    return this.arancelDetalleService.obtenerPadresPorHijo(
      hijoId,
      tipoRelacion,
    );
  }

  /**
   * Actualizar una relación entre aranceles.
   * PATCH /arancel-detalle/relaciones/:id
   */
  @Patch('relaciones/:id')
  @ApiOperation({
    summary: 'Actualizar relación entre aranceles',
    description:
      'Actualiza el arancel padre, hijo o tipo de relación. Verifica duplicidades y dependencias circulares.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la relación.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Relación actualizada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'La actualización genera una dependencia circular.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Relación o arancel no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'La relación ya existe o está inactiva.',
  })
  actualizarRelacion(
    @Param('id') id: string,
    @Body() dto: CreateArancelDetalleRelacionDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelDetalleService.actualizarRelacion(id, dto, userId);
  }

  /**
   * Cambiar estado de una relación.
   * PATCH /arancel-detalle/relaciones/:id/estado
   */
  @Patch('relaciones/:id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de una relación entre aranceles',
    description:
      'Alterna el estado de una relación entre ACTIVO e INACTIVO. Al reactivarla verifica que ambos aranceles estén activos y que no existan duplicidades ni ciclos.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la relación.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de la relación actualizado correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Relación no encontrada.',
  })
  @ApiResponse({
    status: 409,
    description: 'No se puede reactivar la relación.',
  })
  cambiarEstadoRelacion(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelDetalleService.cambiarEstadoRelacion(id, userId);
  }
}
