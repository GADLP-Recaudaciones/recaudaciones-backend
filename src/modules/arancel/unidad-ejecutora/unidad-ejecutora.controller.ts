/**
 * Módulo: Catálogo - Unidad Ejecutora
 * Archivo: unidad-ejecutora.controller.ts
 * Descripción:
 * Controlador encargado de exponer los endpoints para el registro,
 * consulta, actualización y cambio de estado de las unidades ejecutoras.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiOkResponse,
} from '@nestjs/swagger';

import { UnidadEjecutoraService } from './unidad-ejecutora.service';

import { CreateUnidadEjecutoraDto } from './dto/create-unidad-ejecutora.dto';
import { UpdateUnidadEjecutoraDto } from './dto/update-unidad-ejecutora.dto';
import { QueryUnidadEjecutoraDto } from './dto/query-unidad-ejecutora.dto';

import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

/**
 * Controlador: UnidadEjecutoraController
 * Descripción:
 * Gestiona las solicitudes HTTP relacionadas con las unidades ejecutoras
 * y delega su procesamiento al servicio correspondiente.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@ApiTags(' Arancel / Unidad Ejecutora')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('unidad-ejecutora')
export class UnidadEjecutoraController {
  constructor(
    private readonly unidadEjecutoraService: UnidadEjecutoraService,
  ) {}

  /*
  Nombre de la ruta: unidad-ejecutora
  Método HTTP: POST
  Descripción: Registra una nueva unidad ejecutora.
  Cuerpo de la solicitud (Body):
    - CreateUnidadEjecutoraDto: Datos de la unidad ejecutora a registrar.
  Respuestas posibles:
    - 201: Unidad ejecutora registrada correctamente.
    - 400: Datos de entrada inválidos.
    - 403: Acceso denegado.
    - 409: La unidad ejecutora ya existe.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: El identificador del usuario se obtiene mediante
  el decorador IdUsuarioAutenticado desde el JWT.
  */
  @Post()
  @ApiOperation({
    summary: 'Registrar unidad ejecutora',
    description: 'Registra una nueva unidad ejecutora.',
  })
  @ApiResponse({
    status: 201,
    description: 'Unidad ejecutora registrada correctamente.',
  })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({
    status: 409,
    description: 'La unidad ejecutora ya existe.',
  })
  crear(
    @Body() dto: CreateUnidadEjecutoraDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.unidadEjecutoraService.crear(dto, userId);
  }

  /*
  Nombre de la ruta: unidad-ejecutora
  Método HTTP: GET
  Descripción: Obtiene los registros de unidades ejecutoras aplicando
  filtros, ordenamiento y paginación.
  Parámetros de consulta (Query):
    - QueryUnidadEjecutoraDto: Filtros de búsqueda, orden y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 403: Acceso denegado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: Utiliza ApiOkResponse para documentar la respuesta exitosa.
  */
  @ApiOperation({
    summary: 'Listar unidades ejecutoras',
    description:
      'Permite buscar, filtrar, ordenar y paginar los registros de unidades ejecutoras.',
  })
  @ApiOkResponse({
    description: 'Listado de unidades ejecutoras obtenido correctamente.',
  })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @Get()
  listar(@Query() query: QueryUnidadEjecutoraDto) {
    return this.unidadEjecutoraService.listar(query);
  }

  /**
   * NUEVO: unidades ejecutoras activas de una unidad organizacional.
   * Se declara antes de ':id' para evitar colisión de rutas.
   */
  @Get('por-unidad/:unidadOrganizacionalId')
  @ApiOperation({
    summary: 'Listar unidades ejecutoras activas por unidad organizacional',
    description:
      'Devuelve las unidades ejecutoras activas asociadas a una unidad organizacional específica. Pensado para el paso 2 del wizard VUT.',
  })
  @ApiParam({
    name: 'unidadOrganizacionalId',
    description: 'Identificador UUID de la unidad organizacional.',
  })
  @ApiOkResponse({
    description:
      'Listado de unidades ejecutoras activas de la unidad organizacional.',
  })
  @ApiResponse({
    status: 404,
    description: 'Unidad organizacional no encontrada o inactiva.',
  })
  listarPorUnidad(
    @Param('unidadOrganizacionalId') unidadOrganizacionalId: string,
  ) {
    return this.unidadEjecutoraService.listarPorUnidad(unidadOrganizacionalId);
  }

  /**
   * NUEVO: lista plana de todas las unidades ejecutoras activas (para selects).
   * Se declara antes de ':id' para evitar colisión de rutas.
   */
  @Get('activas')
  @ApiOperation({
    summary: 'Listar unidades ejecutoras activas',
    description:
      'Devuelve la lista plana de unidades ejecutoras activas sin paginación. Pensado para poblar selects.',
  })
  @ApiOkResponse({
    description: 'Listado de unidades ejecutoras activas obtenido correctamente.',
  })
  listarActivas() {
    return this.unidadEjecutoraService.listarActivas();
  }

  /*
  Nombre de la ruta: unidad-ejecutora/:id
  Método HTTP: GET
  Descripción: Obtiene una unidad ejecutora mediante su identificador único.
  Parámetros de ruta (Param):
    - id: Identificador de la unidad ejecutora.
  Respuestas posibles:
    - 200: Registro encontrado.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener unidad ejecutora por ID',
    description: 'Busca una unidad ejecutora mediante su identificador único.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador de la unidad ejecutora.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({ status: 200, description: 'Registro encontrado.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Registro no encontrado.' })
  obtenerPorId(@Param('id') id: string) {
    return this.unidadEjecutoraService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: unidad-ejecutora/:id
  Método HTTP: PATCH
  Descripción: Actualiza parcialmente los datos de una unidad ejecutora.
  Parámetros de ruta (Param):
    - id: Identificador de la unidad ejecutora.
  Cuerpo de la solicitud (Body):
    - UpdateUnidadEjecutoraDto: Campos que se desean actualizar.
  Respuestas posibles:
    - 200: Unidad ejecutora actualizada correctamente.
    - 400: Datos de actualización inválidos.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: El identificador del usuario se obtiene desde el JWT.
  */
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar unidad ejecutora',
    description: 'Modifica los datos de una unidad ejecutora existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador de la unidad ejecutora.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Unidad ejecutora actualizada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de actualización inválidos.',
  })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Registro no encontrado.' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateUnidadEjecutoraDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.unidadEjecutoraService.actualizar(id, dto, userId);
  }

  /*
  Nombre de la ruta: unidad-ejecutora/:id/estado
  Método HTTP: PATCH
  Descripción: Cambia el estado de una unidad ejecutora entre ACTIVO e INACTIVO.
  Parámetros de ruta (Param):
    - id: Identificador de la unidad ejecutora.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: No requiere body; el nuevo estado se deriva del estado actual.
  */
  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de unidad ejecutora',
    description: 'Alterna el estado del registro entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador de la unidad ejecutora.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado actualizado correctamente.',
  })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Registro no encontrado.' })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.unidadEjecutoraService.cambiarEstado(id, userId);
  }
}