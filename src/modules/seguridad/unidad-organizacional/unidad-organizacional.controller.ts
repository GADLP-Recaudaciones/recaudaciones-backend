import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { UnidadOrganizacionalService } from './unidad-organizacional.service';
import { CreateUnidadOrganizacionalDto } from './dto/create-unidad-organizacional.dto';
import { UpdateUnidadOrganizacionalDto } from './dto/update-unidad-organizacional.dto';
import { QueryUnidadOrganizacionalDto } from './dto/query-unidad-organizacional.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { UnidadOrganizacional } from './entities/unidad-organizacional.entity';

@ApiTags('Seguridad /  Unidad organizacional')
@ApiBearerAuth('JWT')
@Controller('unidad-organizacional')
@UseGuards(AuthGuard('jwt'))
export class UnidadOrganizacionalController {
  constructor(
    private readonly unidadOrganizacionalService: UnidadOrganizacionalService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Crear unidad organizacional',
    description: 'Registra una nueva unidad organizacional.',
  })
  @ApiBody({ type: CreateUnidadOrganizacionalDto })
  @ApiResponse({
    status: 201,
    description: 'Unidad organizacional creada correctamente.',
  })
  @ApiResponse({
    status: 409,
    description: 'Ya existe una unidad organizacional con ese código.',
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos proporcionados no son válidos.',
  })
  crear(
    @Body() dto: CreateUnidadOrganizacionalDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.unidadOrganizacionalService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar unidades organizacionales',
    description:
      'Obtiene las unidades organizacionales con filtros y paginación.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de unidades organizacionales obtenido correctamente.',
  })
  listar(@Query() query: QueryUnidadOrganizacionalDto) {
    return this.unidadOrganizacionalService.listar(query);
  }

  /**
   * NUEVO: árbol jerárquico de unidades activas (útil para selects en cascada).
   * Se declara antes de ':id' para evitar colisión de rutas.
   */
  @Get('arbol')
  @ApiOperation({
    summary: 'Obtener árbol jerárquico de unidades activas',
    description:
      'Devuelve la jerarquía completa en formato anidado (raíz → hijos).',
  })
  @ApiResponse({
    status: 200,
    description: 'Árbol de unidades organizacionales obtenido correctamente.',
  })
  obtenerArbol() {
    return this.unidadOrganizacionalService.obtenerArbol();
  }

  /**
   * NUEVO: lista plana de unidades activas sin paginar (para selects).
   * Se declara antes de ':id' para evitar colisión de rutas.
   */
  @Get('activas')
  @ApiOperation({
    summary: 'Listar unidades organizacionales activas',
    description:
      'Devuelve la lista plana de unidades activas sin paginación. Pensado para poblar selects.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de unidades activas obtenido correctamente.',
  })
  listarActivas() {
    return this.unidadOrganizacionalService.listarActivas();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Consultar unidad organizacional',
    description: 'Obtiene una unidad organizacional mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la unidad organizacional.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @ApiResponse({
    status: 200,
    description: 'Unidad organizacional encontrada.',
  })
  @ApiResponse({
    status: 404,
    description: 'Unidad organizacional no encontrada.',
  })
  buscarPorId(@Param('id') id: string) {
    return this.unidadOrganizacionalService.buscarPorId(id);
  }

  /**
   * NUEVO: hijos directos activos de una unidad.
   */
  @Get(':id/dependientes')
  @ApiOperation({
    summary: 'Listar dependientes directos activos',
    description:
      'Obtiene las unidades organizacionales hijas activas de una unidad.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la unidad organizacional.',
  })
  @ApiResponse({
    status: 200,
    description: 'Dependientes obtenidos correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'Unidad organizacional no encontrada.',
  })
  obtenerDependientes(@Param('id') id: string) {
    return this.unidadOrganizacionalService.obtenerDependientes(id);
  }

  /**
   * Obtiene la unidad organizacional a la que pertenece un usuario.
   */
  @Get('usuario/:idUsuario')
  @ApiOperation({
    summary: 'Consultar unidad organizacional por usuario',
    description:
      'Obtiene la unidad organizacional a la que pertenece un usuario mediante su identificador UUID. Incluye información de la unidad organizacional superior.',
  })
  @ApiParam({
    name: 'idUsuario',
    description: 'Identificador UUID del usuario.',
    example: '550e8400-e29b-41d4-a716-446655440000',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Unidad organizacional del usuario encontrada correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado. Se requiere un token JWT válido.',
  })
  @ApiResponse({
    status: 404,
    description:
      'El usuario no pertenece a ninguna unidad organizacional o la unidad no fue encontrada.',
  })
  @ApiResponse({
    status: 500,
    description:
      'Ocurrió un error interno al consultar la unidad organizacional del usuario.',
  })
  buscarPorUsuario(
    @Param('idUsuario') idUsuario: string,
  ): Promise<UnidadOrganizacional> {
    return this.unidadOrganizacionalService.buscarPorUsuario(idUsuario);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar unidad organizacional',
    description: 'Modifica los datos de una unidad organizacional existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la unidad organizacional.',
  })
  @ApiBody({ type: UpdateUnidadOrganizacionalDto })
  @ApiResponse({
    status: 200,
    description: 'Unidad organizacional actualizada correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'Unidad organizacional no encontrada.',
  })
  @ApiResponse({
    status: 409,
    description: 'Ya existe una unidad organizacional con ese código.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateUnidadOrganizacionalDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.unidadOrganizacionalService.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de unidad organizacional',
    description:
      'Activa o inactiva una unidad organizacional según su estado actual.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID de la unidad organizacional.',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado de la unidad organizacional cambiado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description:
      'No se puede inactivar la unidad porque tiene unidades dependientes activas.',
  })
  @ApiResponse({
    status: 404,
    description: 'Unidad organizacional no encontrada.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.unidadOrganizacionalService.cambiarEstado(id, userId);
  }
}