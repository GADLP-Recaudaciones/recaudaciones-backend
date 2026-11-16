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

import { SubtipoTramiteService } from './subtipo-tramite.service';
import { CreateSubtipoTramiteDto } from './dto/create-subtipo-tramite.dto';
import { UpdateSubtipoTramiteDto } from './dto/update-subtipo-tramite.dto';
import { QuerySubtipoTramiteDto } from './dto/query-subtipo-tramite.dto';
import {
  SubtipoTramiteCreateResponse,
  SubtipoTramiteMessageResponse,
  SubtipoTramiteResponse,
} from './interface/subtipo-tramite-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tributaria / Subtipo de Trámite')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tributaria/subtipo-tramite')
export class SubtipoTramiteController {
  constructor(
    private readonly subtipoTramiteService: SubtipoTramiteService,
  ) {}

  /*
  Nombre de la ruta: tributaria/subtipo-tramite
  Método HTTP: POST
  Descripción: Registra un nuevo subtipo de trámite.
  Cuerpo de la solicitud (Body):
    - CreateSubtipoTramiteDto: Datos del subtipo a registrar.
  Respuestas posibles:
    - 201: Subtipo registrado correctamente.
    - 400: Datos inválidos o tipo de trámite inexistente.
    - 401: No autorizado.
    - 409: Código duplicado para el tipo de trámite.
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Registrar un subtipo de trámite' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 409, description: 'Código duplicado.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateSubtipoTramiteDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<SubtipoTramiteCreateResponse> {
    return this.subtipoTramiteService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/subtipo-tramite
  Método HTTP: GET
  Descripción: Lista los subtipos de trámite con filtros y paginación.
  Parámetros de consulta (Query):
    - QuerySubtipoTramiteDto: Filtros de búsqueda y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 400: Parámetros inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar subtipos de trámite' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QuerySubtipoTramiteDto,
  ): Promise<PaginatedResponse<SubtipoTramiteResponse>> {
    return this.subtipoTramiteService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/subtipo-tramite/:id
  Método HTTP: GET
  Descripción: Consulta un subtipo de trámite mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID del subtipo.
  Respuestas posibles:
    - 200: Subtipo encontrado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el subtipo solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar subtipo de trámite por ID' })
  @ApiParam({ name: 'id', description: 'UUID del subtipo de trámite' })
  @ApiResponse({ status: 200, description: 'Encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SubtipoTramiteResponse> {
    return this.subtipoTramiteService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: tributaria/subtipo-tramite/:id
  Método HTTP: PATCH
  Descripción: Actualiza los datos de un subtipo de trámite existente.
  Parámetros de ruta (Param):
    - id: Identificador UUID del subtipo.
  Cuerpo de la solicitud (Body):
    - UpdateSubtipoTramiteDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Subtipo actualizado correctamente.
    - 400: Datos inválidos o subtipo inactivo.
    - 401: No autorizado.
    - 404: No se encontró el subtipo solicitado.
    - 409: Código duplicado para el tipo de trámite.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar subtipo de trámite' })
  @ApiParam({ name: 'id', description: 'UUID del subtipo de trámite' })
  @ApiResponse({ status: 200, description: 'Actualizado.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  @ApiResponse({ status: 409, description: 'Código duplicado.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSubtipoTramiteDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<SubtipoTramiteMessageResponse> {
    return this.subtipoTramiteService.actualizar(id, dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/subtipo-tramite/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva un subtipo de trámite alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID del subtipo.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el subtipo solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar subtipo de trámite' })
  @ApiParam({ name: 'id', description: 'UUID del subtipo de trámite' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<SubtipoTramiteMessageResponse> {
    return this.subtipoTramiteService.cambiarEstado(id, idUsuario);
  }
}