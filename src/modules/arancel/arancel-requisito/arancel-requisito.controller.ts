/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-requisito.controller.ts
 * Descripción:
 * Controlador encargado de exponer los endpoints para el registro,
 * consulta, actualización y cambio de estado de los requisitos
 * asociados a los detalles de arancel.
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
  ApiBody,
} from '@nestjs/swagger';

import { ArancelRequisitoService } from './arancel-requisito.service';

import { CreateArancelRequisitoDto } from './dto/create-arancel-requisito.dto';
import { UpdateArancelRequisitoDto } from './dto/update-arancel-requisito.dto';

import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { QueryArancelRequisitoDto } from './dto/query-arancel-tarifa.dto';
import { CreateArancelRequisitoBulkDto } from './dto/create-arancel-requisito-bulk.dto';
import { ArancelRequisitoMessageResponse } from './interface/arancel-requisito-response.interface';

/**
 * Controlador: ArancelRequisitoController
 * Descripción:
 * Gestiona las solicitudes HTTP relacionadas con los requisitos
 * asociados a los detalles de arancel y delega su procesamiento
 * al servicio correspondiente.
 *
 * Desarrollado por: Missael Apaza - Fecha: 19/11/2026
 */

@ApiTags('Arancel Prueba / Arancel Requisito')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-requisito')
export class ArancelRequisitoController {
  constructor(
    private readonly arancelRequisitoService: ArancelRequisitoService,
  ) {}

  /*
  Nombre de la ruta: arancel-requisito
  Método HTTP: POST
  Descripción: Asocia un requisito del catálogo a un detalle de arancel.
  Cuerpo de la solicitud (Body):
    - CreateArancelRequisitoDto: Datos de la asociación del requisito.
  Respuestas posibles:
    - 201: Requisito asociado correctamente.
    - 400: Datos de entrada inválidos.
    - 403: Acceso denegado.
    - 404: Detalle de arancel o requisito no encontrado.
    - 409: El requisito ya está asociado al detalle de arancel.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: El identificador del usuario se obtiene mediante
  el decorador IdUsuarioAutenticado desde el JWT.
  */
  @Post()
  @ApiOperation({
    summary: 'Registrar requisito de arancel',
    description: 'Asocia un requisito del catálogo a un detalle de arancel.',
  })
  @ApiResponse({
    status: 201,
    description: 'Requisito de arancel registrado correctamente.',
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
    description: 'Detalle de arancel o requisito no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'El requisito ya está asociado a este detalle de arancel.',
  })
  crear(
    @Body() dto: CreateArancelRequisitoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelRequisitoService.crear(dto, userId);
  }

  @Post('bloque')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Registrar requisitos de un detalle de arancel',
    description:
      'Permite asociar uno o varios requisitos a un detalle de arancel. ' +
      'La operación se ejecuta mediante una transacción: si ocurre un error, ' +
      'ningún requisito será registrado.',
  })
  @ApiBody({
    type: CreateArancelRequisitoBulkDto,
  })
  @ApiResponse({
    status: 201,
    description: 'Requisitos asociados correctamente.',
    schema: {
      example: {
        message: '3 requisito(s) asociado(s) correctamente al arancel',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos enviados no son válidos.',
  })
  @ApiResponse({
    status: 404,
    description:
      'El detalle de arancel o uno de los requisitos no existe o está inactivo.',
  })
  @ApiResponse({
    status: 409,
    description:
      'Uno o varios requisitos ya están asociados o existen duplicados.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno al registrar los requisitos.',
  })
  crearEnBloque(
    @Body() dto: CreateArancelRequisitoBulkDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<ArancelRequisitoMessageResponse> {
    return this.arancelRequisitoService.crearEnBloque(dto, userId);
  }

  /*
  Nombre de la ruta: arancel-requisito
  Método HTTP: GET
  Descripción: Obtiene los registros de requisitos de arancel aplicando
  filtros, ordenamiento y paginación.
  Parámetros de consulta (Query):
    - QueryArancelRequisitoDto: Filtros de búsqueda, orden y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 403: Acceso denegado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get()
  @ApiOperation({
    summary: 'Listar requisitos de arancel',
    description:
      'Permite buscar, filtrar, ordenar y paginar los requisitos asociados a los aranceles.',
  })
  @ApiOkResponse({
    description: 'Listado de requisitos de arancel obtenido correctamente.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  listar(@Query() query: QueryArancelRequisitoDto) {
    return this.arancelRequisitoService.listar(query);
  }

  /*
  Nombre de la ruta: arancel-requisito/detalle/:detalleId
  Método HTTP: GET
  Descripción: Obtiene los requisitos asociados a un detalle específico
  de arancel.
  Parámetros de ruta (Param):
    - detalleId: Identificador UUID del detalle de arancel.
  Parámetros de consulta (Query):
    - QueryArancelRequisitoDto: Filtros y paginación.
  Respuestas posibles:
    - 200: Listado obtenido correctamente.
    - 403: Acceso denegado.
    - 404: Detalle de arancel no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get('detalle/:detalleId')
  @ApiOperation({
    summary: 'Listar requisitos por detalle de arancel',
    description:
      'Obtiene los requisitos asociados a un detalle específico de arancel.',
  })
  @ApiParam({
    name: 'detalleId',
    description: 'Identificador UUID del detalle de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiOkResponse({
    description: 'Requisitos asociados al detalle obtenidos correctamente.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Detalle de arancel no encontrado.',
  })
  listarPorDetalle(
    @Param('detalleId') detalleId: string,
    @Query() query: QueryArancelRequisitoDto,
  ) {
    return this.arancelRequisitoService.listarPorDetalle(detalleId, query);
  }

  /*
  Nombre de la ruta: arancel-requisito/:id
  Método HTTP: GET
  Descripción: Obtiene una asociación de requisito mediante su
  identificador único.
  Parámetros de ruta (Param):
    - id: Identificador UUID del requisito de arancel.
  Respuestas posibles:
    - 200: Registro encontrado.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener requisito de arancel por ID',
    description:
      'Busca una asociación de requisito mediante su identificador único.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del requisito de arancel.',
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
    description: 'Requisito de arancel no encontrado.',
  })
  obtenerPorId(@Param('id') id: string) {
    return this.arancelRequisitoService.buscarPorId(id);
  }

  /*
  Nombre de la ruta: arancel-requisito/:id
  Método HTTP: PATCH
  Descripción: Actualiza parcialmente los datos de una asociación
  de requisito de arancel.
  Parámetros de ruta (Param):
    - id: Identificador UUID del requisito de arancel.
  Cuerpo de la solicitud (Body):
    - UpdateArancelRequisitoDto: Campos que se desean actualizar.
  Respuestas posibles:
    - 200: Registro actualizado correctamente.
    - 400: Datos de actualización inválidos.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
    - 409: Asociación duplicada o registro inactivo.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: El identificador del usuario se obtiene desde el JWT.
  */
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar requisito de arancel',
    description:
      'Modifica los datos de una asociación de requisito de arancel existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del requisito de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Requisito de arancel actualizado correctamente.',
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
    description: 'Requisito de arancel no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description:
      'No se puede actualizar el registro o existe una asociación duplicada.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateArancelRequisitoDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelRequisitoService.actualizar(id, dto, userId);
  }

  /*
  Nombre de la ruta: arancel-requisito/:id/estado
  Método HTTP: PATCH
  Descripción: Cambia el estado de una asociación de requisito
  entre ACTIVO e INACTIVO.
  Parámetros de ruta (Param):
    - id: Identificador UUID del requisito de arancel.
  Respuestas posibles:
    - 200: Estado actualizado correctamente.
    - 403: Acceso denegado.
    - 404: Registro no encontrado.
  Fecha de creación: 2026-11-19
  Autor: Missael Apaza
  Notas adicionales: No requiere body; el nuevo estado se deriva
  del estado actual. El identificador del usuario se obtiene desde el JWT.
  */
  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado del requisito de arancel',
    description: 'Alterna el estado del registro entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del requisito de arancel.',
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
    description: 'Requisito de arancel no encontrado.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.arancelRequisitoService.cambiarEstado(id, userId);
  }
}
