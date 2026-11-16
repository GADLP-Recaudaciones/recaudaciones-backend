import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { CotizacionService } from './cotizacion.service';
import { CreateCotizacionDto } from './dto/create-cotizacion.dto';
import { QueryCotizacionDto } from './dto/query-cotizacion.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tramite-VUT / Cotizaciones')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tramite-vut/cotizaciones')
export class CotizacionController {
  constructor(private readonly cotizacionService: CotizacionService) {}

  @Post()
  @ApiOperation({
    summary: 'Registrar una cotización',
    description:
      'Registra una cotización para un trámite y sus respectivos detalles. Calcula los subtotales y el monto total según los aranceles y tarifas vigentes.',
  })
  @ApiResponse({
    status: 201,
    description: 'Cotización registrada correctamente.',
    schema: {
      example: {
        message: 'Cotización registrada correctamente',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos enviados no cumplen las reglas de negocio.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe el trámite, arancel o tarifa vigente solicitado.',
  })
  @ApiResponse({
    status: 409,
    description: 'Ya existe una cotización con el número generado.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al registrar la cotización.',
  })
  crear(
    @Body() dto: CreateCotizacionDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.cotizacionService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar cotizaciones',
    description:
      'Obtiene las cotizaciones registradas mediante paginación, filtros y ordenamiento.',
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
    name: 'sortBy',
    required: false,
    type: String,
    example: 'createdAt',
    description:
      'Campo de ordenamiento: createdAt, fecha_cotizacion, nro_cotizacion o monto_cotizado.',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    enum: ['ASC', 'DESC'],
    example: 'DESC',
    description: 'Dirección del ordenamiento.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    example: 'COT-2026',
    description: 'Búsqueda por número de cotización.',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    example: '2026-01-01',
    description: 'Fecha inicial del rango de búsqueda.',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    example: '2026-12-31',
    description: 'Fecha final del rango de búsqueda.',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['ACTIVO', 'INACTIVO', 'TODOS'],
    example: 'ACTIVO',
    description: 'Estado de las cotizaciones.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado paginado de cotizaciones obtenido correctamente.',
    schema: {
      example: {
        items: [
          {
            id: 'uuid-cotizacion',
            tramite_id: 'uuid-tramite',
            nro_cotizacion: 'COT-2026-12345678',
            fecha_cotizacion: '2026-11-12T10:30:00.000Z',
            monto_cotizado: '250.00',
            valida_hasta: null,
            estado: 'ACTIVO',
            responsable_creacion: 'usuario',
            detalles: [],
          },
        ],
        pagination: {
          total: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros de búsqueda u ordenamiento inválidos.',
  })
  listar(@Query() query: QueryCotizacionDto) {
    return this.cotizacionService.listar(query);
  }

  @Get('numero/:numero')
  @ApiOperation({
    summary: 'Buscar cotización por número',
    description:
      'Obtiene la información de una cotización utilizando su número de identificación.',
  })
  @ApiParam({
    name: 'numero',
    type: String,
    example: 'COT-2026-12345678',
    description: 'Número de cotización.',
  })
  @ApiResponse({
    status: 200,
    description: 'Cotización encontrada correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe una cotización con ese número.',
  })
  buscarPorNumero(@Param('numero') numero: string) {
    return this.cotizacionService.buscarPorNumero(numero);
  }

  @Get('tramite/:tramiteId')
  @ApiOperation({
    summary: 'Listar cotizaciones por trámite',
    description:
      'Obtiene el historial de cotizaciones asociadas a un trámite específico.',
  })
  @ApiParam({
    name: 'tramiteId',
    type: String,
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    description: 'Identificador UUID del trámite.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 10,
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    type: String,
    example: 'createdAt',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    enum: ['ASC', 'DESC'],
    example: 'DESC',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['ACTIVO', 'INACTIVO', 'TODOS'],
    example: 'ACTIVO',
  })
  @ApiResponse({
    status: 200,
    description: 'Historial de cotizaciones obtenido correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros de búsqueda u ordenamiento inválidos.',
  })
  listarPorTramite(
    @Param('tramiteId') tramiteId: string,
    @Query() query: QueryCotizacionDto,
  ) {
    return this.cotizacionService.listarPorTramite(tramiteId, query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Buscar cotización por ID',
    description:
      'Obtiene una cotización específica junto con sus detalles y responsable de creación.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    description: 'Identificador UUID de la cotización.',
  })
  @ApiResponse({
    status: 200,
    description: 'Cotización encontrada correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe una cotización con ese identificador.',
  })
  buscarPorId(@Param('id') id: string) {
    return this.cotizacionService.buscarPorId(id);
  }

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de una cotización',
    description:
      'Alterna el estado de una cotización entre ACTIVO e INACTIVO y registra los datos de auditoría.',
  })
  @ApiParam({
    name: 'id',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    description: 'Identificador UUID de la cotización.',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de la cotización actualizado correctamente.',
    schema: {
      example: {
        message: 'Cotización inactivada correctamente',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'No existe una cotización con ese identificador.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al cambiar el estado.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.cotizacionService.cambiarEstado(id, userId);
  }
}
