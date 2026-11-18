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

import { TipoTramiteTributarioService } from './tipo-tramite-tributario.service';
import { CreateTipoTramiteTributarioDto } from './dto/create-tipo-tramite-tributario.dto';
import { UpdateTipoTramiteTributarioDto } from './dto/update-tipo-tramite-tributario.dto';
import { QueryTipoTramiteTributarioDto } from './dto/query-tipo-tramite-tributario.dto';
import {
  TipoTramiteTributarioCreateResponse,
  TipoTramiteTributarioMessageResponse,
  TipoTramiteTributarioResponse,
} from './interface/tipo-tramite-tributario-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';

import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tributaria / Tipo de Trámite Tributario')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tributaria/tipo-tramite-tributario')
export class TipoTramiteTributarioController {
  constructor(
    private readonly tipoTramiteService: TipoTramiteTributarioService,
  ) {}

  /*
  Nombre de la ruta: tributaria/tipo-tramite-tributario
  Método HTTP: POST
  Descripción: Registra un nuevo tipo de trámite tributario.
  Cuerpo de la solicitud (Body):
    - CreateTipoTramiteTributarioDto: Datos del tipo de trámite a registrar.
  Respuestas posibles:
    - 201: Tipo de trámite registrado correctamente.
    - 400: Datos de entrada inválidos.
    - 401: No autorizado.
    - 409: Ya existe un tipo de trámite con ese código.
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Registrar un tipo de trámite tributario' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 409, description: 'Código duplicado.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateTipoTramiteTributarioDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<TipoTramiteTributarioCreateResponse> {
    return this.tipoTramiteService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/tipo-tramite-tributario
  Método HTTP: GET
  Descripción: Lista los tipos de trámite tributario con filtros y paginación.
  Parámetros de consulta (Query):
    - QueryTipoTramiteTributarioDto: Filtros de búsqueda y paginación.
  Respuestas posibles:
    - 200: Listado de tipos de trámite obtenido correctamente.
    - 400: Parámetros de consulta inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar tipos de trámite tributario' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QueryTipoTramiteTributarioDto,
  ): Promise<PaginatedResponse<TipoTramiteTributarioResponse>> {
    return this.tipoTramiteService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/tipo-tramite-tributario/:id
  Método HTTP: GET
  Descripción: Consulta un tipo de trámite tributario mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID del tipo de trámite.
  Respuestas posibles:
    - 200: Tipo de trámite encontrado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el tipo de trámite solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar tipo de trámite por ID' })
  @ApiParam({ name: 'id', description: 'UUID del tipo de trámite' })
  @ApiResponse({ status: 200, description: 'Encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TipoTramiteTributarioResponse> {
    return this.tipoTramiteService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: tributaria/tipo-tramite-tributario/:id
  Método HTTP: PATCH
  Descripción: Actualiza los datos de un tipo de trámite tributario existente.
  Parámetros de ruta (Param):
    - id: Identificador UUID del tipo de trámite.
  Cuerpo de la solicitud (Body):
    - UpdateTipoTramiteTributarioDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Tipo de trámite actualizado correctamente.
    - 400: Datos inválidos.
    - 401: No autorizado.
    - 404: No se encontró el tipo de trámite solicitado.
    - 409: Ya existe un tipo de trámite con ese código.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar tipo de trámite' })
  @ApiParam({ name: 'id', description: 'UUID del tipo de trámite' })
  @ApiResponse({ status: 200, description: 'Actualizado.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  @ApiResponse({ status: 409, description: 'Código duplicado.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTipoTramiteTributarioDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<TipoTramiteTributarioMessageResponse> {
    return this.tipoTramiteService.actualizar(id, dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/tipo-tramite-tributario/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva un tipo de trámite tributario alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID del tipo de trámite.
  Respuestas posibles:
    - 200: Estado del tipo de trámite actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el tipo de trámite solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar tipo de trámite' })
  @ApiParam({ name: 'id', description: 'UUID del tipo de trámite' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<TipoTramiteTributarioMessageResponse> {
    return this.tipoTramiteService.cambiarEstado(id, idUsuario);
  }
}
