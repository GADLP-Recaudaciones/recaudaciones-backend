import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ArancelDetalleService } from './arancel-detalle.service';
import { CreateArancelDetalleDto } from './dto/create-arancel-detalle.dto';
import { QueryArancelDetalleDto } from './dto/query-arancel-detalle.dto';
import { UpdateArancelDetalleDto } from './dto/update-arancel-detalle.dto';

import {
  ArancelDetalleMessageResponse,
  ArancelDetalleResponse,
} from './interface/arancel-detalle-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Arancel / Detalles')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-detalle')
export class ArancelDetalleController {
  constructor(private readonly arancelDetalleService: ArancelDetalleService) {}

  @Post()
  @ApiOperation({
    summary: 'Crear detalle de arancel',
    description: 'Registra un nuevo detalle de arancel.',
  })
  @ApiResponse({
    status: 201,
    description: 'Detalle de arancel creado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  crear(
    @Body() dto: CreateArancelDetalleDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<ArancelDetalleMessageResponse> {
    return this.arancelDetalleService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar detalles de arancel',
    description:
      'Obtiene los detalles de arancel de forma paginada y permite aplicar filtros.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de detalles de arancel obtenido correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  listar(
    @Query() query: QueryArancelDetalleDto,
  ): Promise<PaginatedResponse<ArancelDetalleResponse>> {
    return this.arancelDetalleService.listar(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Buscar detalle de arancel por ID',
    description: 'Obtiene la información de un detalle de arancel específico.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del detalle de arancel.',
    type: String,
    format: 'uuid',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalle de arancel encontrado.',
  })
  @ApiResponse({
    status: 400,
    description: 'El ID proporcionado no es un UUID válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ArancelDetalleResponse> {
    return this.arancelDetalleService.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar detalle de arancel',
    description: 'Actualiza la información de un detalle de arancel existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del detalle de arancel.',
    type: String,
    format: 'uuid',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalle de arancel actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o UUID incorrecto.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateArancelDetalleDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<ArancelDetalleMessageResponse> {
    return this.arancelDetalleService.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado del detalle de arancel',
    description:
      'Cambia el estado del detalle de arancel identificado por su UUID.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del detalle de arancel.',
    type: String,
    format: 'uuid',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado del detalle de arancel cambiado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El UUID proporcionado no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<ArancelDetalleMessageResponse> {
    return this.arancelDetalleService.cambiarEstado(id, userId);
  }
}
