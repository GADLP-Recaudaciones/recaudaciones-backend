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

import { InmuebleService } from './inmueble.service';
import { CreateInmuebleDto } from './dto/create-inmueble.dto';
import { UpdateInmuebleDto } from './dto/update-inmueble.dto';
import { QueryInmuebleDto } from './dto/query-inmueble.dto';
import {
  InmuebleCreateResponse,
  InmuebleMessageResponse,
  InmuebleResponse,
} from './interface/inmueble-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tributaria / Inmueble')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tributaria/inmueble')
export class InmuebleController {
  constructor(private readonly inmuebleService: InmuebleService) {}

  /*
  Nombre de la ruta: tributaria/inmueble
  Método HTTP: POST
  Descripción: Registra un nuevo inmueble.
  Cuerpo de la solicitud (Body):
    - CreateInmuebleDto: Datos del inmueble a registrar.
  Respuestas posibles:
    - 201: Inmueble registrado correctamente.
    - 400: Datos inválidos.
    - 401: No autorizado.
    - 409: Inmueble duplicado.
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Registrar un inmueble' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 409, description: 'Inmueble duplicado.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateInmuebleDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<InmuebleCreateResponse> {
    return this.inmuebleService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/inmueble
  Método HTTP: GET
  Descripción: Lista los inmuebles con filtros y paginación.
  Parámetros de consulta (Query):
    - QueryInmuebleDto: Filtros y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 400: Parámetros inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar inmuebles' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QueryInmuebleDto,
  ): Promise<PaginatedResponse<InmuebleResponse>> {
    return this.inmuebleService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/inmueble/:id
  Método HTTP: GET
  Descripción: Consulta un inmueble mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID del inmueble.
  Respuestas posibles:
    - 200: Inmueble encontrado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el inmueble solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar inmueble por ID' })
  @ApiParam({ name: 'id', description: 'UUID del inmueble' })
  @ApiResponse({ status: 200, description: 'Encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<InmuebleResponse> {
    return this.inmuebleService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: tributaria/inmueble/:id
  Método HTTP: PATCH
  Descripción: Actualiza los datos de un inmueble existente.
  Parámetros de ruta (Param):
    - id: Identificador UUID del inmueble.
  Cuerpo de la solicitud (Body):
    - UpdateInmuebleDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Inmueble actualizado correctamente.
    - 400: Datos inválidos o inmueble inactivo.
    - 401: No autorizado.
    - 404: No se encontró el inmueble solicitado.
    - 409: Inmueble duplicado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar inmueble' })
  @ApiParam({ name: 'id', description: 'UUID del inmueble' })
  @ApiResponse({ status: 200, description: 'Actualizado.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  @ApiResponse({ status: 409, description: 'Inmueble duplicado.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateInmuebleDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<InmuebleMessageResponse> {
    return this.inmuebleService.actualizar(id, dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/inmueble/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva un inmueble alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID del inmueble.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el inmueble solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar inmueble' })
  @ApiParam({ name: 'id', description: 'UUID del inmueble' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<InmuebleMessageResponse> {
    return this.inmuebleService.cambiarEstado(id, idUsuario);
  }
}