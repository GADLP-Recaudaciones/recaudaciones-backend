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
import { RequisitoService } from './requisito.service';
import { CreateRequisitoDto } from './dto/create-requisito.dto';
import { QueryRequisitoDto } from './dto/query-requisito.dto';
import { UpdateRequisitoDto } from './dto/update-requisito.dto';
import {
  RequisitoMessageResponse,
  RequisitoResponse,
} from './interface/requisito-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Arancel / Requisitos')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-requisito')
export class RequisitoController {
  constructor(private readonly requisitoService: RequisitoService) {}

  @Post()
  @ApiOperation({ summary: 'Crear requisito' })
  @ApiResponse({
    status: 201,
    description: 'Requisito creado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  crear(
    @Body() dto: CreateRequisitoDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<RequisitoMessageResponse> {
    return this.requisitoService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar requisitos' })
  @ApiResponse({
    status: 200,
    description: 'Listado de requisitos obtenido correctamente.',
  })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  listar(
    @Query() query: QueryRequisitoDto,
  ): Promise<PaginatedResponse<RequisitoResponse>> {
    return this.requisitoService.listar(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar requisito por ID' })
  @ApiParam({
    name: 'id',
    description: 'UUID del requisito.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Requisito encontrado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'Requisito no encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<RequisitoResponse> {
    return this.requisitoService.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar requisito' })
  @ApiParam({
    name: 'id',
    description: 'UUID del requisito.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Requisito actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o UUID incorrecto.',
  })
  @ApiResponse({ status: 404, description: 'Requisito no encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRequisitoDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<RequisitoMessageResponse> {
    return this.requisitoService.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({ summary: 'Cambiar estado del requisito' })
  @ApiParam({
    name: 'id',
    description: 'UUID del requisito.',
    type: String,
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado del requisito cambiado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'Requisito no encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<RequisitoMessageResponse> {
    return this.requisitoService.cambiarEstado(id, userId);
  }
}
