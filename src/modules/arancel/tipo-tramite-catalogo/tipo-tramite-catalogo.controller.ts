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
import { TipoTramiteCatalogoService } from './tipo-tramite-catalogo.service';
import { CreateTipoTramiteCatalogoDto } from './dto/create-tipo-tramite-catalogo.dto';
import { QueryTipoTramiteCatalogoDto } from './dto/query-tipo-tramite-catalogo.dto';
import { UpdateTipoTramiteCatalogoDto } from './dto/update-tipo-tramite-catalogo.dto';
import {
  TipoTramiteCatalogoMessageResponse,
  TipoTramiteCatalogoResponse,
} from './interface/tipo-tramite-catalogo-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Arancel / Tipos de trámite')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tipo-tramite-catalogo')
export class TipoTramiteCatalogoController {
  constructor(
    private readonly tipoTramiteCatalogoService: TipoTramiteCatalogoService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Crear tipo de trámite del catálogo' })
  @ApiResponse({
    status: 201,
    description: 'Tipo de trámite creado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  crear(
    @Body() dto: CreateTipoTramiteCatalogoDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<TipoTramiteCatalogoMessageResponse> {
    return this.tipoTramiteCatalogoService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar tipos de trámite del catálogo' })
  @ApiResponse({
    status: 200,
    description: 'Listado de tipos de trámite obtenido correctamente.',
  })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  listar(
    @Query() query: QueryTipoTramiteCatalogoDto,
  ): Promise<PaginatedResponse<TipoTramiteCatalogoResponse>> {
    return this.tipoTramiteCatalogoService.listar(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar tipo de trámite por ID' })
  @ApiParam({
    name: 'id',
    description: 'UUID del tipo de trámite.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Tipo de trámite encontrado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'Tipo de trámite no encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TipoTramiteCatalogoResponse> {
    return this.tipoTramiteCatalogoService.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar tipo de trámite del catálogo' })
  @ApiParam({
    name: 'id',
    description: 'UUID del tipo de trámite.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Tipo de trámite actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o UUID incorrecto.',
  })
  @ApiResponse({ status: 404, description: 'Tipo de trámite no encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTipoTramiteCatalogoDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<TipoTramiteCatalogoMessageResponse> {
    return this.tipoTramiteCatalogoService.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({ summary: 'Cambiar estado del tipo de trámite' })
  @ApiParam({
    name: 'id',
    description: 'UUID del tipo de trámite.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado del tipo de trámite cambiado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'Tipo de trámite no encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<TipoTramiteCatalogoMessageResponse> {
    return this.tipoTramiteCatalogoService.cambiarEstado(id, userId);
  }
}
