import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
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

import { ArancelTarifaService } from './arancel-tarifa.service';

import { CreateArancelTarifaDto } from './dto/create-arancel-tarifa.dto';
import { UpdateArancelTarifaDto } from './dto/update-arancel-tarifa.dto';
import { QueryArancelTarifaDto } from './dto/query-arancel-tarifa.dto';

import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Arancel Prueba / Arancel Tarifa')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-tarifa')
export class ArancelTarifaController {
  constructor(private readonly arancelTarifaService: ArancelTarifaService) {}

  @Post()
  @ApiOperation({
    summary: 'Registrar tarifa de arancel',
    description: 'Registra una nueva tarifa para un detalle de arancel.',
  })
  @ApiResponse({ status: 201, description: 'Tarifa registrada correctamente.' })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o fechas incorrectas.',
  })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  @ApiResponse({ status: 409, description: 'Período de vigencia superpuesto.' })
  crear(
    @Body() dto: CreateArancelTarifaDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelTarifaService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar tarifas de arancel',
    description: 'Permite buscar, filtrar, ordenar y paginar las tarifas.',
  })
  @ApiOkResponse({
    description: 'Listado de tarifas obtenido correctamente.',
  })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  listar(@Query() query: QueryArancelTarifaDto) {
    return this.arancelTarifaService.listar(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener tarifa por ID',
    description: 'Busca una tarifa mediante su identificador UUID.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la tarifa.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({ status: 200, description: 'Tarifa encontrada.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Tarifa no encontrada.' })
  obtenerPorId(@Param('id') id: string) {
    return this.arancelTarifaService.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar tarifa de arancel',
    description: 'Modifica los datos de una tarifa existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la tarifa.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Tarifa actualizada correctamente.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Tarifa no encontrada.' })
  @ApiResponse({ status: 409, description: 'Período de vigencia superpuesto.' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateArancelTarifaDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelTarifaService.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de tarifa',
    description: 'Alterna el estado entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la tarifa.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado actualizado correctamente.',
  })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Tarifa no encontrada.' })
  @ApiResponse({
    status: 409,
    description: 'No se puede reactivar por superposición.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelTarifaService.cambiarEstado(id, userId);
  }
}
