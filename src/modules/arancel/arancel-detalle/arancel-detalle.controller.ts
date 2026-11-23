/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-detalle.controller.ts
 * Descripción:
 * Controlador encargado de exponer los endpoints para el registro,
 * consulta, actualización y cambio de estado de los detalles de arancel.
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

import { ArancelDetalleService } from './arancel-detalle.service';

import { CreateArancelDetalleDto } from './dto/create-arancel-detalle.dto';
import { UpdateArancelDetalleDto } from './dto/update-arancel-detalle.dto';
import { QueryArancelDetalleDto } from './dto/query-arancel-detalle.dto';

import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

/**
 * Controlador: ArancelDetalleController
 * Descripción:
 * Gestiona las solicitudes HTTP relacionadas con los detalles de arancel
 * y delega su procesamiento al servicio correspondiente.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@ApiTags(' Arancel / Arancel Detalle')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-detalle')
export class ArancelDetalleController {
  constructor(private readonly arancelDetalleService: ArancelDetalleService) {}

  /*
  Nombre de la ruta: arancel-detalle
  Método HTTP: POST
  Descripción: Registra un nuevo detalle de arancel asociado
  a un arancel general y una unidad ejecutora.
  Cuerpo de la solicitud (Body):
    - CreateArancelDetalleDto: Datos del detalle de arancel.
  Respuestas posibles:
    - 201: Detalle de arancel registrado correctamente.
    - 400: Datos de entrada inválidos.
    - 403: Acceso denegado.
    - 404: Arancel general o unidad ejecutora no encontrados.
    - 409: Registro duplicado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: El identificador del usuario se obtiene mediante
  el decorador IdUsuarioAutenticado desde el JWT.
  */
  @Post()
  @ApiOperation({
    summary: 'Registrar detalle de arancel',
    description:
      'Registra un nuevo detalle de arancel asociado a un arancel general y una unidad ejecutora.',
  })
  @ApiResponse({
    status: 201,
    description: 'Detalle de arancel registrado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Arancel general o unidad ejecutora no encontrados.',
  })
  @ApiResponse({
    status: 409,
    description:
      'Ya existe un detalle de arancel con los datos proporcionados.',
  })
  crear(
    @Body() dto: CreateArancelDetalleDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelDetalleService.crear(dto, userId);
  }

  /*
  Nombre de la ruta: arancel-detalle
  Método HTTP: GET
  Descripción: Obtiene los detalles de arancel aplicando filtros,
  ordenamiento y paginación.
  Parámetros de consulta (Query):
    - QueryArancelDetalleDto: Filtros de búsqueda, orden y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 403: Acceso denegado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get()
  @ApiOperation({
    summary: 'Listar detalles de arancel',
    description:
      'Permite buscar, filtrar, ordenar y paginar los registros de detalles de arancel.',
  })
  @ApiOkResponse({
    description: 'Listado de detalles de arancel obtenido correctamente.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  listar(@Query() query: QueryArancelDetalleDto) {
    return this.arancelDetalleService.listar(query);
  }

  /*
  Nombre de la ruta: arancel-detalle/:id
  Método HTTP: GET
  Descripción: Obtiene un detalle de arancel mediante su identificador único.
  Parámetros de ruta (Param):
    - id: Identificador UUID del detalle de arancel.
  Respuestas posibles:
    - 200: Registro encontrado.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */

  /*
  Nombre de la ruta: arancel-detalle/:id
  Método HTTP: GET
  Descripción: Obtiene un detalle de arancel mediante su identificador
  único, incluyendo todos sus requisitos activos ordenados.
  Parámetros de ruta (Param):
    - id: Identificador UUID del detalle de arancel.
  Respuestas posibles:
    - 200: Registro encontrado.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener detalle de arancel por ID',
    description:
      'Obtiene un detalle de arancel mediante su identificador único, incluyendo sus requisitos activos ordenados por número de presentación.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalle de arancel y sus requisitos obtenidos correctamente.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  obtenerPorId(@Param('id') id: string) {
    return this.arancelDetalleService.findById(id);
  }

  /*
  Nombre de la ruta: arancel-detalle/:id
  Método HTTP: PATCH
  Descripción: Actualiza parcialmente los datos de un detalle de arancel.
  Parámetros de ruta (Param):
    - id: Identificador UUID del detalle de arancel.
  Cuerpo de la solicitud (Body):
    - UpdateArancelDetalleDto: Campos que se desean actualizar.
  Respuestas posibles:
    - 200: Detalle de arancel actualizado correctamente.
    - 400: Datos de actualización inválidos.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
    - 409: No se puede actualizar un registro inactivo.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: El identificador del usuario se obtiene desde el JWT.
  */
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar detalle de arancel',
    description: 'Modifica los datos de un detalle de arancel existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Detalle de arancel actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de actualización inválidos.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'No se puede actualizar un detalle de arancel inactivo.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateArancelDetalleDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelDetalleService.actualizar(id, dto, userId);
  }

  /*
  Nombre de la ruta: arancel-detalle/:id/estado
  Método HTTP: PATCH
  Descripción: Cambia el estado de un detalle de arancel
  entre ACTIVO e INACTIVO.
  Parámetros de ruta (Param):
    - id: Identificador UUID del detalle de arancel.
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
    summary: 'Cambiar estado del detalle de arancel',
    description: 'Alterna el estado del registro entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del detalle de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado actualizado correctamente.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelDetalleService.cambiarEstado(id, userId);
  }
}
