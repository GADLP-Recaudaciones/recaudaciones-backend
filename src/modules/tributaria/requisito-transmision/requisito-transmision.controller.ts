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

import { RequisitoTransmisionService } from './requisito-transmision.service';
import { CreateRequisitoTransmisionDto } from './dto/create-requisito-transmision.dto';
import { UpdateRequisitoTransmisionDto } from './dto/update-requisito-transmision.dto';
import { QueryRequisitoTransmisionDto } from './dto/query-requisito-transmision.dto';
import {
  RequisitoTransmisionCreateResponse,
  RequisitoTransmisionMessageResponse,
  RequisitoTransmisionResponse,
} from './interface/requisito-transmision-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Tributaria / Requisito de Transmisión')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tributaria/requisito-transmision')
export class RequisitoTransmisionController {
  constructor(
    private readonly requisitoTransmisionService: RequisitoTransmisionService,
  ) {}

  /*
  Nombre de la ruta: tributaria/requisito-transmision
  Método HTTP: POST
  Descripción: Registra la entrega de un requisito en una transmisión.
  Cuerpo de la solicitud (Body):
    - CreateRequisitoTransmisionDto: Datos del requisito a registrar.
  Respuestas posibles:
    - 201: Requisito de transmisión registrado correctamente.
    - 400: Datos inválidos o incoherencia de subtipo.
    - 401: No autorizado.
    - 409: Requisito ya registrado para la transmisión.
    - 500: Error interno del servidor.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Post()
  @ApiOperation({ summary: 'Registrar requisito de transmisión' })
  @ApiResponse({ status: 201, description: 'Registrado correctamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 409, description: 'Requisito duplicado.' })
  @ApiResponse({ status: 500, description: 'Error interno del servidor.' })
  async crear(
    @Body() dto: CreateRequisitoTransmisionDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<RequisitoTransmisionCreateResponse> {
    return this.requisitoTransmisionService.crear(dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/requisito-transmision
  Método HTTP: GET
  Descripción: Lista los requisitos de transmisión con filtros y paginación.
  Parámetros de consulta (Query):
    - QueryRequisitoTransmisionDto: Filtros y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 400: Parámetros inválidos.
    - 401: No autorizado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get()
  @ApiOperation({ summary: 'Listar requisitos de transmisión' })
  @ApiResponse({ status: 200, description: 'Listado obtenido.' })
  @ApiResponse({ status: 400, description: 'Parámetros inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  async listar(
    @Query() query: QueryRequisitoTransmisionDto,
  ): Promise<PaginatedResponse<RequisitoTransmisionResponse>> {
    return this.requisitoTransmisionService.listar(query);
  }

  /*
  Nombre de la ruta: tributaria/requisito-transmision/:id
  Método HTTP: GET
  Descripción: Consulta un requisito de transmisión mediante su UUID.
  Parámetros de ruta (Param):
    - id: Identificador UUID del requisito.
  Respuestas posibles:
    - 200: Requisito encontrado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el requisito solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar requisito de transmisión por ID' })
  @ApiParam({ name: 'id', description: 'UUID del requisito de transmisión' })
  @ApiResponse({ status: 200, description: 'Encontrado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<RequisitoTransmisionResponse> {
    return this.requisitoTransmisionService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: tributaria/requisito-transmision/:id
  Método HTTP: PATCH
  Descripción: Actualiza los datos de un requisito de transmisión existente.
  Parámetros de ruta (Param):
    - id: Identificador UUID del requisito.
  Cuerpo de la solicitud (Body):
    - UpdateRequisitoTransmisionDto: Campos a actualizar.
  Respuestas posibles:
    - 200: Requisito actualizado correctamente.
    - 400: Datos inválidos o requisito inactivo.
    - 401: No autorizado.
    - 404: No se encontró el requisito solicitado.
    - 409: Requisito duplicado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar requisito de transmisión' })
  @ApiParam({ name: 'id', description: 'UUID del requisito de transmisión' })
  @ApiResponse({ status: 200, description: 'Actualizado.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  @ApiResponse({ status: 409, description: 'Requisito duplicado.' })
  async actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRequisitoTransmisionDto,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<RequisitoTransmisionMessageResponse> {
    return this.requisitoTransmisionService.actualizar(id, dto, idUsuario);
  }

  /*
  Nombre de la ruta: tributaria/requisito-transmision/:id/estado
  Método HTTP: PATCH
  Descripción: Activa o inactiva un requisito de transmisión alternando su estado.
  Parámetros de ruta (Param):
    - id: Identificador UUID del requisito.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 401: No autorizado.
    - 404: No se encontró el requisito solicitado.
  Fecha de creación: 2026-11-15
  Autor: Ronald
  */
  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar requisito de transmisión' })
  @ApiParam({ name: 'id', description: 'UUID del requisito de transmisión' })
  @ApiResponse({ status: 200, description: 'Estado actualizado.' })
  @ApiResponse({ status: 401, description: 'No autorizado.' })
  @ApiResponse({ status: 404, description: 'No encontrado.' })
  async cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() idUsuario: string,
  ): Promise<RequisitoTransmisionMessageResponse> {
    return this.requisitoTransmisionService.cambiarEstado(id, idUsuario);
  }
}