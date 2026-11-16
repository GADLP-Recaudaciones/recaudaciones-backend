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
import { ArancelRangoService } from './arancel-rango.service';
import { CreateArancelRangoDto } from './dto/create-arancel-rango.dto';
import { QueryArancelRangoDto } from './dto/query-arancel-rango.dto';
import { UpdateArancelRangoDto } from './dto/update-arancel-rango.dto';
import {
  ArancelRangoMessageResponse,
  ArancelRangoResponse,
} from './interface/arancel-rango-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Arancel / Rangos')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-rango')
export class ArancelRangoController {
  constructor(private readonly arancelRangoService: ArancelRangoService) {}

  @Post()
  @ApiOperation({ summary: 'Crear arancel rango' })
  @ApiResponse({
    status: 201,
    description: 'Arancel rango creado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  crear(
    @Body() dto: CreateArancelRangoDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<ArancelRangoMessageResponse> {
    return this.arancelRangoService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar aranceles rangos' })
  @ApiResponse({
    status: 200,
    description: 'Listado de aranceles rangos obtenido correctamente.',
  })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  listar(
    @Query() query: QueryArancelRangoDto,
  ): Promise<PaginatedResponse<ArancelRangoResponse>> {
    return this.arancelRangoService.listar(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar arancel rango por ID' })
  @ApiParam({
    name: 'id',
    description: 'UUID del arancel rango.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Arancel rango encontrado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'Arancel rango no encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ArancelRangoResponse> {
    return this.arancelRangoService.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar arancel rango' })
  @ApiParam({
    name: 'id',
    description: 'UUID del arancel rango.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Arancel rango actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o UUID incorrecto.',
  })
  @ApiResponse({ status: 404, description: 'Arancel rango no encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateArancelRangoDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<ArancelRangoMessageResponse> {
    return this.arancelRangoService.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({ summary: 'Cambiar estado del arancel rango' })
  @ApiParam({
    name: 'id',
    description: 'UUID del arancel rango.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado del arancel rango cambiado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'Arancel rango no encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<ArancelRangoMessageResponse> {
    return this.arancelRangoService.cambiarEstado(id, userId);
  }
}
