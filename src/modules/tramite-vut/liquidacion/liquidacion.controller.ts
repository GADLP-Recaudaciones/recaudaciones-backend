import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';

import { LiquidacionService } from './liquidacion.service';
import { CreateLiquidacionDto } from './dto/create-liquidacion.dto';
import { QueryLiquidacionDetalleDto } from '../liquidicacion-detalle/dto/query-liquidacion-detalle.dto';
import { AuthGuard } from '@nestjs/passport';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tramite-VUT / Liquidaciones')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('liquidaciones')
export class LiquidacionController {
  constructor(private readonly liquidacionService: LiquidacionService) {}

  // Temporal: se reemplazará cuando se integre JWT.

  /**
   * Registrar una liquidación con sus detalles.
   */
  @Post()
  @ApiOperation({
    summary: 'Registrar una liquidación',
    description:
      'Registra una nueva liquidación asociada a un trámite, incluyendo sus detalles. El número de liquidación se genera automáticamente y el registro se realiza dentro de una transacción.',
  })
  @ApiBody({
    type: CreateLiquidacionDto,
    description: 'Datos necesarios para registrar la liquidación.',
  })
  @ApiResponse({
    status: 201,
    description: 'Liquidación registrada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos enviados son inválidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe un trámite activo con ese ID.',
  })
  @ApiResponse({
    status: 409,
    description: 'El número de liquidación ya se encuentra registrado.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al registrar la liquidación.',
  })
  async crear(
    @Body() dto: CreateLiquidacionDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.liquidacionService.crear(dto, userId);
  }

  /**
   * Listar liquidaciones con filtros y paginación.
   */
  @Get()
  @ApiOperation({
    summary: 'Listar liquidaciones',
    description:
      'Obtiene las liquidaciones registradas mediante filtros opcionales de búsqueda, estado y rango de fechas. Permite controlar la paginación y el orden de los resultados.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    example: 1,
    description: 'Número de página.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 10,
    description: 'Cantidad de registros por página.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    example: '2026-000001',
    description:
      'Búsqueda por número de liquidación, glosa o número de trámite.',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    type: String,
    enum: ['ACTIVO', 'INACTIVO', 'TODOS'],
    example: 'ACTIVO',
    description:
      'Filtra por estado. Si no se envía, se consideran únicamente los registros activos.',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    example: '2026-01-01',
    description: 'Fecha inicial del filtro (YYYY-MM-DD).',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    example: '2026-12-31',
    description: 'Fecha final del filtro (YYYY-MM-DD).',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    type: String,
    enum: ['ASC', 'DESC'],
    example: 'DESC',
    description: 'Orden de los resultados por fecha de liquidación.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Listado de liquidaciones obtenido correctamente con información de paginación.',
  })
  @ApiResponse({
    status: 400,
    description: 'El rango de fechas enviado es inválido.',
  })
  async listar(@Query() query: QueryLiquidacionDetalleDto) {
    return this.liquidacionService.listar(query);
  }

  /**
   * Buscar una liquidación por ID.
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Buscar liquidación por ID',
    description:
      'Obtiene el detalle de una liquidación mediante su identificador UUID, incluyendo trámite, usuarios relacionados y detalles de liquidación.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'Identificador UUID de la liquidación.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Liquidación encontrada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El identificador UUID proporcionado no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe una liquidación con ese ID.',
  })
  async buscarPorId(@Param('id') id: string) {
    return this.liquidacionService.buscarPorId(id);
  }

  /**
   * Buscar liquidaciones asociadas a un trámite.
   */
  @Get('tramite/:tramiteId')
  @ApiOperation({
    summary: 'Buscar liquidaciones por trámite',
    description:
      'Obtiene todas las liquidaciones asociadas a un trámite específico, incluyendo sus detalles y la información del trámite.',
  })
  @ApiParam({
    name: 'tramiteId',
    type: String,
    format: 'uuid',
    description: 'Identificador UUID del trámite.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Liquidaciones obtenidas correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El identificador UUID proporcionado no es válido.',
  })
  async buscarPorTramite(
    @Param('tramiteId')
    tramiteId: string,
  ) {
    return this.liquidacionService.buscarPorTramite(tramiteId);
  }

  /**
   * Anular una liquidación.
   */
  @Patch(':id/anular')
  @ApiOperation({
    summary: 'Anular una liquidación',
    description:
      'Anula una liquidación existente registrando el motivo de anulación, actualizando su estado a INACTIVO y estableciendo la fecha de eliminación lógica.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'Identificador UUID de la liquidación.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        motivo: {
          type: 'string',
          example: 'Error en los datos de la liquidación.',
          description: 'Motivo por el cual se anula la liquidación.',
        },
      },
      required: ['motivo'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Liquidación anulada correctamente.',
    schema: {
      example: {
        message: 'Liquidación anulada correctamente.',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description:
      'El motivo es obligatorio o la liquidación ya se encuentra anulada.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe una liquidación con ese ID.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al anular la liquidación.',
  })
  async anular(
    @Param('id') id: string,
    @Body('motivo') motivo: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.liquidacionService.anular(id, motivo, userId);
  }
}
