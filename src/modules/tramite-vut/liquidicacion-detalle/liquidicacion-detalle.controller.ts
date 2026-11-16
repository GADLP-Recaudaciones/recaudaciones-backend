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
  ApiQuery,
} from '@nestjs/swagger';

import { QueryLiquidacionDetalleDto } from './dto/query-liquidacion-detalle.dto';
import { CreateLiquidacionDetalleDto } from './dto/create-liquidicacion-detalle.dto';
import { LiquidacionDetalleService } from './liquidicacion-detalle.service';
import { UpdateLiquidacionDetalleDto } from './dto/update-liquidicacion-detalle.dto';
import { CreateLiquidacionDetalleIndividualDto } from './dto/create-liquidacacion-detalle-ind.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tramite-VUT / Liquidación - Detalles')
@Controller('liquidacion-detalles')
export class LiquidacionDetalleController {
  constructor(
    private readonly liquidacionDetalleService: LiquidacionDetalleService,
  ) {}

  /**
   * Registrar un detalle de liquidación.
   */
  @Post()
  @ApiOperation({
    summary: 'Registrar detalle de liquidación',
    description:
      'Registra un nuevo detalle asociado a una liquidación existente. Obtiene automáticamente la tarifa vigente según la fecha de liquidación, calcula el precio unitario y subtotal, y actualiza el monto total de la liquidación.',
  })
  @ApiBody({
    type: CreateLiquidacionDetalleDto,
    description: 'Datos necesarios para registrar el detalle.',
  })
  @ApiResponse({
    status: 201,
    description: 'Detalle de liquidación registrado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description:
      'Datos inválidos, cantidad incorrecta o liquidación anulada o inactiva.',
  })
  @ApiResponse({
    status: 404,
    description:
      'No existe la liquidación o no se encuentra una tarifa vigente.',
  })
  @ApiResponse({
    status: 409,
    description: 'El detalle que intenta registrar ya existe.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al registrar el detalle.',
  })
  async crear(
    @Body() dto: CreateLiquidacionDetalleIndividualDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.liquidacionDetalleService.crear(dto, userId);
  }

  /**
   * Listar detalles con filtros y paginación.
   */
  @Get()
  @ApiOperation({
    summary: 'Listar detalles de liquidación',
    description:
      'Obtiene los detalles de liquidación registrados mediante filtros opcionales de búsqueda y estado. Permite controlar la paginación y el orden de los resultados.',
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
    example: 'Certificado de operación',
    description:
      'Búsqueda por descripción aplicada, número de extracto o código de certificado.',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    type: String,
    enum: ['ACTIVO', 'INACTIVO', 'TODOS'],
    example: 'ACTIVO',
    description:
      'Filtra los detalles por estado. Si no se envía, se consideran únicamente los registros activos.',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    type: String,
    enum: ['ASC', 'DESC'],
    example: 'DESC',
    description: 'Orden de los resultados por fecha de creación.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Listado de detalles obtenido correctamente con información de paginación.',
  })
  async listar(@Query() query: QueryLiquidacionDetalleDto) {
    return this.liquidacionDetalleService.listar(query);
  }

  /**
   * Buscar un detalle por ID.
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Buscar detalle de liquidación por ID',
    description:
      'Obtiene la información completa de un detalle mediante su identificador UUID, incluyendo liquidación, arancel, tarifa y usuarios relacionados.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'Identificador UUID del detalle de liquidación.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalle de liquidación encontrado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El identificador UUID proporcionado no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe un detalle de liquidación con ese ID.',
  })
  async buscarPorId(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.liquidacionDetalleService.buscarPorId(id);
  }

  /**
   * Actualizar un detalle.
   */
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar detalle de liquidación',
    description:
      'Actualiza los datos de un detalle de liquidación existente. Permite modificar cantidad, número de extracto, códigos, rango vendido y descripción aplicada. Si cambia la cantidad, se recalcula el subtotal y el monto total de la liquidación.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'Identificador UUID del detalle de liquidación.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiBody({
    type: UpdateLiquidacionDetalleDto,
    description: 'Campos que se desean actualizar.',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalle de liquidación actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description:
      'Datos inválidos o la liquidación se encuentra anulada o inactiva.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe el detalle o la liquidación correspondiente.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al actualizar el detalle.',
  })
  async actualizar(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateLiquidacionDetalleDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.liquidacionDetalleService.actualizar(id, dto, userId);
  }

  /**
   * Cambiar estado de un detalle.
   */
  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado del detalle',
    description:
      'Cambia el estado del detalle de liquidación. Si está ACTIVO, lo cambia a INACTIVO mediante eliminación lógica. Si está INACTIVO, permite restaurarlo a ACTIVO. También actualiza el monto total de la liquidación.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'Identificador UUID del detalle de liquidación.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado del detalle cambiado correctamente.',
    schema: {
      example: {
        message: 'Estado del detalle cambiado correctamente.',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description:
      'No se puede modificar el detalle porque la liquidación está anulada o inactiva.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe un detalle de liquidación con ese ID.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al cambiar el estado.',
  })
  async cambiarEstado(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.liquidacionDetalleService.cambiarEstado(id, userId);
  }
}
