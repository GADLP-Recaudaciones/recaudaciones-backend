/**
 * Módulo: Arancel Prueba - Tipos de Arancel
 * Archivo: tipo-arancel.controller.ts
 * Descripción:
 * Controlador encargado de exponer los endpoints para el registro,
 * consulta, actualización y cambio de estado de los tipos de arancel.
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

import { TipoArancelService } from './tipo-arancel.service';

import { CreateTipoArancelDto } from './dto/create-tipo-arancel.dto';
import { UpdateTipoArancelDto } from './dto/update-tipo-arancel.dto';
import { QueryTipoArancelDto } from './dto/query-tipo-arancel.dto';

import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

/**
 * Controlador: TipoArancelController
 * Descripción:
 * Gestiona las solicitudes HTTP relacionadas con los tipos de arancel
 * y delega su procesamiento al servicio correspondiente.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@ApiTags('Arancel Prueba / Tipo de Aranceles')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tipo-arancel')
export class TipoArancelController {
  constructor(private readonly tipoArancelService: TipoArancelService) {}

  /*
  Nombre de la ruta: tipo-arancel
  Método HTTP: POST
  Descripción: Registra un nuevo tipo de arancel.
  Cuerpo de la solicitud (Body):
    - CreateTipoArancelDto: Datos del tipo de arancel a registrar.
  Respuestas posibles:
    - 201: Tipo de arancel registrado correctamente.
    - 400: Datos de entrada inválidos.
    - 403: Acceso denegado.
    - 409: El tipo de arancel ya existe.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: El identificador del usuario se obtiene mediante
  el decorador IdUsuarioAutenticado desde el JWT.
  */
  @Post()
  @ApiOperation({
    summary: 'Registrar tipo de arancel',
    description: 'Registra un nuevo tipo de arancel.',
  })
  @ApiResponse({
    status: 201,
    description: 'Tipo de arancel registrado correctamente.',
  })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({
    status: 409,
    description: 'El tipo de arancel ya existe.',
  })
  crear(
    @Body() dto: CreateTipoArancelDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tipoArancelService.crear(dto, userId);
  }

  /*
  Nombre de la ruta: tipo-arancel
  Método HTTP: GET
  Descripción: Obtiene los tipos de arancel aplicando filtros,
  ordenamiento y paginación.
  Parámetros de consulta (Query):
    - QueryTipoArancelDto: Filtros de búsqueda, orden y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 403: Acceso denegado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get()
  @ApiOperation({
    summary: 'Listar tipos de arancel',
    description:
      'Permite buscar, filtrar, ordenar y paginar los tipos de arancel.',
  })
  @ApiOkResponse({
    description: 'Listado de tipos de arancel obtenido correctamente.',
  })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  listar(@Query() query: QueryTipoArancelDto) {
    return this.tipoArancelService.listar(query);
  }

  /*
  Nombre de la ruta: tipo-arancel/codigo/:codigo
  Método HTTP: GET
  Descripción: Obtiene un tipo de arancel mediante su código.
  Parámetros de ruta (Param):
    - codigo: Código único del tipo de arancel.
  Respuestas posibles:
    - 200: Registro encontrado.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get('codigo/:codigo')
  @ApiOperation({
    summary: 'Obtener tipo de arancel por código',
    description: 'Busca un tipo de arancel mediante su código.',
  })
  @ApiParam({
    name: 'codigo',
    description: 'Código del tipo de arancel.',
    example: 'TA-001',
  })
  @ApiResponse({ status: 200, description: 'Registro encontrado.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Registro no encontrado.' })
  obtenerPorCodigo(@Param('codigo') codigo: string) {
    return this.tipoArancelService.buscarPorCodigo(codigo);
  }

  /*
  Nombre de la ruta: tipo-arancel/:id
  Método HTTP: GET
  Descripción: Obtiene un tipo de arancel mediante su identificador único.
  Parámetros de ruta (Param):
    - id: Identificador UUID del registro.
  Respuestas posibles:
    - 200: Registro encontrado.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener tipo de arancel por ID',
    description: 'Busca un tipo de arancel mediante su identificador único.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del tipo de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({ status: 200, description: 'Registro encontrado.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Registro no encontrado.' })
  obtenerPorId(@Param('id') id: string) {
    return this.tipoArancelService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: tipo-arancel/:id
  Método HTTP: PATCH
  Descripción: Actualiza parcialmente los datos de un tipo de arancel.
  Parámetros de ruta (Param):
    - id: Identificador UUID del registro.
  Cuerpo de la solicitud (Body):
    - UpdateTipoArancelDto: Campos que se desean actualizar.
  Respuestas posibles:
    - 200: Tipo de arancel actualizado correctamente.
    - 400: Datos de actualización inválidos.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: El identificador del usuario se obtiene desde el JWT.
  */
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar tipo de arancel',
    description: 'Modifica los datos de un tipo de arancel existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del tipo de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Tipo de arancel actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de actualización inválidos.',
  })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Registro no encontrado.' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateTipoArancelDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tipoArancelService.actualizar(id, dto, userId);
  }

  /*
  Nombre de la ruta: tipo-arancel/:id/estado
  Método HTTP: PATCH
  Descripción: Cambia el estado de un tipo de arancel entre ACTIVO e INACTIVO.
  Parámetros de ruta (Param):
    - id: Identificador UUID del registro.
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
    summary: 'Cambiar estado del tipo de arancel',
    description: 'Alterna el estado del registro entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del tipo de arancel.',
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
    return this.tipoArancelService.cambiarEstado(id, userId);
  }
}
