import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';

import { EntregaService } from './entrega-tramite.service';
import { CreateEntregaDto } from './dto/create-entrega-tramite.dto';
import { QueryEntregaDto } from './dto/query-entrega-tramite.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

/**
 * Controlador: EntregaController
 * Descripción:
 * Expone los endpoints para gestionar las constancias de entrega.
 *
 * Desarrollado por: Missael Apaza
 */
@ApiTags('Tramite-VUT / Entregas de Trámites')
@Controller('entregas')
export class EntregaController {
  constructor(private readonly entregaService: EntregaService) {}

  // REGISTRAR ENTREGA

  @Post()
  @ApiOperation({
    summary: 'Registrar una entrega',
    description:
      'Registra la constancia de entrega de documentos de un trámite.',
  })
  @ApiBody({ type: CreateEntregaDto })
  @ApiResponse({
    status: 201,
    description: 'Entrega registrada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description:
      'Los datos enviados no son válidos o el trámite está inactivo.',
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontró el trámite asociado.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al registrar la entrega.',
  })
  crear(@Body() dto: CreateEntregaDto, @IdUsuarioAutenticado() userId: string) {
    return this.entregaService.crear(dto, userId);
  }

  // LISTAR ENTREGAS

  @Get()
  @ApiOperation({
    summary: 'Listar entregas',
    description:
      'Obtiene las entregas registradas mediante filtros, búsqueda y paginación.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de entregas obtenido correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Los parámetros de consulta no son válidos.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al obtener las entregas.',
  })
  listar(@Query() query: QueryEntregaDto) {
    return this.entregaService.listar(query);
  }

  // BUSCAR ENTREGAS POR TRÁMITE

  @Get('tramite/:tramiteId')
  @ApiOperation({
    summary: 'Buscar entregas por trámite',
    description:
      'Obtiene todas las entregas activas asociadas a un trámite específico.',
  })
  @ApiParam({
    name: 'tramiteId',
    description: 'UUID del trámite.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Entregas del trámite obtenidas correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El UUID del trámite no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontró el trámite.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al obtener las entregas.',
  })
  buscarPorTramite(@Param('tramiteId', ParseUUIDPipe) tramiteId: string) {
    return this.entregaService.buscarPorTramite(tramiteId);
  }

  // BUSCAR ENTREGA POR ID

  @Get(':id')
  @ApiOperation({
    summary: 'Buscar entrega por ID',
    description:
      'Obtiene los datos de una entrega específica mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID de la entrega.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Entrega encontrada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El UUID de la entrega no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontró la entrega.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al buscar la entrega.',
  })
  buscarPorId(@Param('id', ParseUUIDPipe) id: string) {
    return this.entregaService.buscarPorId(id);
  }

  // CAMBIAR ESTADO

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de una entrega',
    description:
      'Activa o da de baja lógicamente una entrega mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID de la entrega.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de la entrega cambiado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El UUID de la entrega no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'No se encontró la entrega.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al cambiar el estado.',
  })
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.entregaService.cambiarEstado(id, userId);
  }
}
