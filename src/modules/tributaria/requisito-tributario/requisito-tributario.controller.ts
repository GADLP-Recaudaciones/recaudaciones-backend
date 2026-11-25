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

import { RequisitoTributarioService } from './requisito-tributario.service';
import { CreateRequisitoTributarioDto } from './dto/create-requisito-tributario.dto';
import { UpdateRequisitoTributarioDto } from './dto/update-requisito-tributario.dto';
import { QueryRequisitoTributarioDto } from './dto/query-requisito-tributario.dto';
import {
  RequisitoTributarioCreateResponse,
  RequisitoTributarioMessageResponse,
  RequisitoTributarioResponse,
} from './interface/requisito-tributario-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tributaria / Requisito Tributario')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tributaria/requisito-tributario')
export class RequisitoTributarioController {
  constructor(
    private readonly requisitoTributarioService: RequisitoTributarioService,
  ) {}

  /*
  Nombre de la ruta: tributaria/requisito-tributario
  Método HTTP: POST
  Descripción: Asigna un requisito del catálogo a un tipo de trámite Tributario.
  Cuerpo de la solicitud (Body):
    - CreateRequisitoTributarioDto: Datos de la asignación.
  Respuestas posibles:
    - 201: Requisito tributario registrado correctamente.
    - 400: Datos inválidos o referencias inexistentes.
    - 401: No autorizado.
    - 409: Requisito ya asignado al subtipo.
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Asignar requisito a un subtipo de trámite' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 409, description: 'Requisito ya asignado.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateRequisitoTributarioDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<RequisitoTributarioCreateResponse> {
    return this.requisitoTributarioService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/requisito-tributario
  Método HTTP: GET
  Descripción: Lista los requisitos tributarios con filtros y paginación.
  Parámetros de consulta (Query):
    - QueryRequisitoTributarioDto: Filtros y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 400: Parámetros inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar requisitos tributarios' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QueryRequisitoTributarioDto,
  ): Promise<PaginatedResponse<RequisitoTributarioResponse>> {
    return this.requisitoTributarioService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/requisito-tributario/:id
  Método HTTP: GET
  Descripción: Consulta un requisito tributario mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID del requisito tributario.
  Respuestas posibles:
    - 200: Requisito encontrado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el requisito solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar requisito tributario por ID' })
  @ApiParam({ name: 'id', description: 'UUID del requisito tributario' })
  @ApiResponse({ status: 200, description: 'Encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<RequisitoTributarioResponse> {
    return this.requisitoTributarioService.buscarPorId(id);
  }

  @Get('tipo/:tipo_tramite_id')
  @ApiOperation({
    summary: 'Listar requisitos tributarios por tipo de trámite',
  })
  async listarPorTipoTramite(
    @Param('tipo_tramite_id', ParseUUIDPipe) tipo_tramite_id: string,
  ): Promise<RequisitoTributarioResponse[]> {
    return this.requisitoTributarioService.listarPorTipoTramite(
      tipo_tramite_id,
    );
  }

  @Get('subtipo/:subtipo_tramite_id')
  @ApiOperation({
    summary: 'Listar requisitos tributarios por subtipo de trámite',
    description:
      'Obtiene los requisitos tributarios activos asociados a un subtipo de trámite, ordenados ascendentemente según su orden configurado.',
  })
  @ApiParam({
    name: 'subtipo_tramite_id',
    description: 'UUID del subtipo de trámite',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description:
      'Requisitos tributarios encontrados y ordenados correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El identificador proporcionado no es un UUID válido.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe el subtipo de trámite indicado.',
  })
  async listarPorSubtipo(
    @Param('subtipo_tramite_id', ParseUUIDPipe)
    subtipo_tramite_id: string,
  ): Promise<RequisitoTributarioResponse[]> {
    return this.requisitoTributarioService.listarPorSubtipo(subtipo_tramite_id);
  }

  /*
  Nombre de la ruta: tributaria/requisito-tributario/:id
  Método HTTP: PATCH
  Descripción: Actualiza los datos de un requisito tributario existente.
  Parámetros de ruta (Param):
    - id: Identificador UUID del requisito tributario.
  Cuerpo de la solicitud (Body):
    - UpdateRequisitoTributarioDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Requisito actualizado correctamente.
    - 400: Datos inválidos o requisito inactivo.
    - 401: No autorizado.
    - 404: No se encontró el requisito solicitado.
    - 409: Requisito ya asignado al subtipo.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar requisito tributario' })
  @ApiParam({ name: 'id', description: 'UUID del requisito tributario' })
  @ApiResponse({ status: 200, description: 'Actualizado.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  @ApiResponse({ status: 409, description: 'Requisito ya asignado.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRequisitoTributarioDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<RequisitoTributarioMessageResponse> {
    return this.requisitoTributarioService.actualizar(id, dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/requisito-tributario/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva un requisito tributario alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID del requisito tributario.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el requisito solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar requisito tributario' })
  @ApiParam({ name: 'id', description: 'UUID del requisito tributario' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<RequisitoTributarioMessageResponse> {
    return this.requisitoTributarioService.cambiarEstado(id, idUsuario);
  }
}
