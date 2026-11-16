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

import { SujetoTransmisionService } from './sujeto-transmision.service';
import { CreateSujetoTransmisionDto } from './dto/create-sujeto-transmision.dto';
import { UpdateSujetoTransmisionDto } from './dto/update-sujeto-transmision.dto';
import { QuerySujetoTransmisionDto } from './dto/query-sujeto-transmision.dto';
import {
  SujetoTransmisionCreateResponse,
  SujetoTransmisionMessageResponse,
  SujetoTransmisionResponse,
} from './interface/sujeto-transmision-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tributaria / Sujeto de Transmisión')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tributaria/sujeto-transmision')
export class SujetoTransmisionController {
  constructor(
    private readonly sujetoTransmisionService: SujetoTransmisionService,
  ) {}

  /*
  Nombre de la ruta: tributaria/sujeto-transmision
  Método HTTP: POST
  Descripción: Registra un nuevo sujeto de transmisión.
  Cuerpo de la solicitud (Body):
    - CreateSujetoTransmisionDto: Datos del sujeto a registrar.
  Respuestas posibles:
    - 201: Sujeto registrado correctamente.
    - 400: Datos inválidos (persona única, referencias inexistentes).
    - 401: No autorizado.
    - 409: Sujeto duplicado.
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Registrar un sujeto de transmisión' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 409, description: 'Sujeto duplicado.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateSujetoTransmisionDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<SujetoTransmisionCreateResponse> {
    return this.sujetoTransmisionService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/sujeto-transmision
  Método HTTP: GET
  Descripción: Lista los sujetos de transmisión con filtros y paginación.
  Parámetros de consulta (Query):
    - QuerySujetoTransmisionDto: Filtros y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 400: Parámetros inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar sujetos de transmisión' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QuerySujetoTransmisionDto,
  ): Promise<PaginatedResponse<SujetoTransmisionResponse>> {
    return this.sujetoTransmisionService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/sujeto-transmision/:id
  Método HTTP: GET
  Descripción: Consulta un sujeto de transmisión mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID del sujeto.
  Respuestas posibles:
    - 200: Sujeto encontrado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el sujeto solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar sujeto de transmisión por ID' })
  @ApiParam({ name: 'id', description: 'UUID del sujeto de transmisión' })
  @ApiResponse({ status: 200, description: 'Encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SujetoTransmisionResponse> {
    return this.sujetoTransmisionService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: tributaria/sujeto-transmision/:id
  Método HTTP: PATCH
  Descripción: Actualiza los datos de un sujeto de transmisión existente.
  Parámetros de ruta (Param):
    - id: Identificador UUID del sujeto.
  Cuerpo de la solicitud (Body):
    - UpdateSujetoTransmisionDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Sujeto actualizado correctamente.
    - 400: Datos inválidos o sujeto inactivo.
    - 401: No autorizado.
    - 404: No se encontró el sujeto solicitado.
    - 409: Sujeto duplicado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar sujeto de transmisión' })
  @ApiParam({ name: 'id', description: 'UUID del sujeto de transmisión' })
  @ApiResponse({ status: 200, description: 'Actualizado.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  @ApiResponse({ status: 409, description: 'Sujeto duplicado.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSujetoTransmisionDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<SujetoTransmisionMessageResponse> {
    return this.sujetoTransmisionService.actualizar(id, dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/sujeto-transmision/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva un sujeto de transmisión alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID del sujeto.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el sujeto solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar sujeto de transmisión' })
  @ApiParam({ name: 'id', description: 'UUID del sujeto de transmisión' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<SujetoTransmisionMessageResponse> {
    return this.sujetoTransmisionService.cambiarEstado(id, idUsuario);
  }
}