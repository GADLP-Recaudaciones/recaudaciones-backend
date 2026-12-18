/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-general.controller.ts
 * Descripción:
 * Controlador encargado de exponer los endpoints para el registro,
 * consulta, actualización y cambio de estado de los aranceles generales.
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
  ParseArrayPipe,
  ParseUUIDPipe,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiOkResponse,
  ApiQuery,
} from '@nestjs/swagger';

import { ArancelGeneralService } from './arancel-general.service';

import { CreateArancelGeneralDto } from './dto/create-arancel-general.dto';
import { UpdateArancelGeneralDto } from './dto/update-arancel-general.dto';
import { QueryArancelGeneralDto } from './dto/query-arancel-general.dto';

import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

/**
 * Controlador: ArancelGeneralController
 * Descripción:
 * Gestiona las solicitudes HTTP relacionadas con los aranceles generales
 * y delega su procesamiento al servicio correspondiente.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@ApiTags(' Arancel / Arancel General')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-general')
export class ArancelGeneralController {
  constructor(private readonly arancelGeneralService: ArancelGeneralService) {}

  /*
  Nombre de la ruta: arancel-general
  Método HTTP: POST
  Descripción: Registra un nuevo arancel general.
  Cuerpo de la solicitud (Body):
    - CreateArancelGeneralDto: Datos del arancel general.
  Respuestas posibles:
    - 201: Arancel general registrado correctamente.
    - 400: Datos de entrada inválidos.
    - 403: Acceso denegado.
    - 409: Registro duplicado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: El identificador del usuario se obtiene mediante
  el decorador IdUsuarioAutenticado desde el JWT.
  */
  @Post()
  @ApiOperation({
    summary: 'Registrar arancel general',
    description: 'Registra un nuevo arancel general.',
  })
  @ApiResponse({
    status: 201,
    description: 'Arancel general registrado correctamente.',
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
    status: 409,
    description: 'Ya existe un registro con los datos proporcionados.',
  })
  crear(
    @Body() dto: CreateArancelGeneralDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelGeneralService.crear(dto, userId);
  }

  /*
  Nombre de la ruta: arancel-general
  Método HTTP: GET
  Descripción: Obtiene los registros de aranceles generales aplicando
  filtros, ordenamiento y paginación.
  Parámetros de consulta (Query):
    - QueryArancelGeneralDto: Filtros de búsqueda, orden y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 403: Acceso denegado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get()
  @ApiOperation({
    summary: 'Listar aranceles generales',
    description:
      'Permite buscar, filtrar, ordenar y paginar los registros de aranceles generales.',
  })
  @ApiOkResponse({
    description: 'Listado de aranceles generales obtenido correctamente.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  listar(@Query() query: QueryArancelGeneralDto) {
    return this.arancelGeneralService.listar(query);
  }

  @Get('por-unidades-organizacionales')
  @ApiOperation({
    summary: 'Listar aranceles por unidades organizacionales',
    description:
      'Obtiene los aranceles generales según las unidades organizacionales proporcionadas.',
  })
  @ApiQuery({
    name: 'unidadesIds',
    description:
      'Identificadores de unidades organizacionales separados por comas.',
    required: true,
    example: 'uuid1,uuid2,uuid3',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado obtenido correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros de consulta inválidos.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  async listarPorUnidadesOrganizacionales(
    @Query(
      'unidadesIds',
      new ParseArrayPipe({
        items: String,
        separator: ',',
        optional: false,
      }),
    )
    unidadesIds: string[],
  ) {
    return this.arancelGeneralService.listarPorUnidadesOrganizacionales(
      unidadesIds,
    );
  }

  /*
  Nombre de la ruta: arancel-general/:id
  Método HTTP: GET
  Descripción: Obtiene un arancel general mediante su identificador único.
  Parámetros de ruta (Param):
    - id: Identificador UUID del arancel general.
  Respuestas posibles:
    - 200: Registro encontrado.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener arancel general por ID',
    description: 'Busca un arancel general mediante su identificador único.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del arancel general.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Registro encontrado.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Arancel general no encontrado.',
  })
  obtenerPorId(@Param('id') id: string) {
    return this.arancelGeneralService.BuscarPorId(id);
  }

  // arancel-general.controller.ts
  @Get('preview-codigo/:unidadEjecutoraId')
  async previewCodigo(
    @Param('unidadEjecutoraId', ParseUUIDPipe) unidadEjecutoraId: string,
  ) {
    return this.arancelGeneralService.previewCodigo(unidadEjecutoraId);
  }

  /*
  Nombre de la ruta: arancel-general/:id
  Método HTTP: PATCH
  Descripción: Actualiza parcialmente los datos de un arancel general.
  Parámetros de ruta (Param):
    - id: Identificador UUID del arancel general.
  Cuerpo de la solicitud (Body):
    - UpdateArancelGeneralDto: Campos que se desean actualizar.
  Respuestas posibles:
    - 200: Arancel general actualizado correctamente.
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
    summary: 'Actualizar arancel general',
    description: 'Modifica los datos de un arancel general existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del arancel general.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Arancel general actualizado correctamente.',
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
    description: 'Arancel general no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'No se puede actualizar un arancel general inactivo.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateArancelGeneralDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelGeneralService.actualizar(id, dto, userId);
  }

  /*
  Nombre de la ruta: arancel-general/:id/estado
  Método HTTP: PATCH
  Descripción: Cambia el estado de un arancel general entre ACTIVO e INACTIVO.
  Parámetros de ruta (Param):
    - id: Identificador UUID del arancel general.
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
    summary: 'Cambiar estado del arancel general',
    description: 'Alterna el estado del registro entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del arancel general.',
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
    description: 'Arancel general no encontrado.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelGeneralService.cambiarEstado(id, userId);
  }
}
