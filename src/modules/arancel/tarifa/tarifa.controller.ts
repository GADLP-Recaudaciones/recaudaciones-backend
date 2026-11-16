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
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { TarifaService } from './tarifa.service';
import { CreateTarifaDto } from './dto/create-tarifa.dto';
import { QueryTarifaDto } from './dto/query-tarifa.dto';
import { UpdateTarifaDto } from './dto/update-tarifa.dto';
import {
  TarifaMessageResponse,
  TarifaResponse,
} from './interface/tarifa-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Arancel / Tarifas')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tarifa')
export class TarifaController {
  constructor(private readonly tarifaService: TarifaService) {}

  @Post()
  @ApiOperation({ summary: 'Crear tarifa' })
  @ApiResponse({
    status: 201,
    description: 'Tarifa creada correctamente.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  crear(
    @Body() dto: CreateTarifaDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<TarifaMessageResponse> {
    return this.tarifaService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar tarifas' })
  @ApiResponse({
    status: 200,
    description: 'Listado de tarifas obtenido correctamente.',
  })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  listar(
    @Query() query: QueryTarifaDto,
  ): Promise<PaginatedResponse<TarifaResponse>> {
    return this.tarifaService.listar(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar tarifa por ID' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la tarifa.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Tarifa encontrada correctamente.',
  })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'Tarifa no encontrada.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  buscarPorId(@Param('id', ParseUUIDPipe) id: string): Promise<TarifaResponse> {
    return this.tarifaService.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar tarifa' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la tarifa.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Tarifa actualizada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o UUID incorrecto.',
  })
  @ApiResponse({ status: 404, description: 'Tarifa no encontrada.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTarifaDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<TarifaMessageResponse> {
    return this.tarifaService.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({ summary: 'Cambiar estado de la tarifa' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la tarifa.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de la tarifa cambiado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'Tarifa no encontrada.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<TarifaMessageResponse> {
    return this.tarifaService.cambiarEstado(id, userId);
  }
}
