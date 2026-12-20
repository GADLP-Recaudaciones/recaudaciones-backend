/**
 * Módulo: Seguridad - Usuario
 * Archivo: usuario.controller.ts
 * Descripción:
 * Controlador encargado de exponer los endpoints para el registro,
 * consulta, actualización y cambio de estado de los usuarios.
 *
 * Desarrollado por: Missael Apaza - Fecha: 11/11/2026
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

import { UsuarioService } from './usuario.service';

import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { QueryUsuarioDto } from './dto/query-usuario.dto';
import { ReasignarVentanillaDto } from './dto/reasignar-ventanilla.dto';
import { IdUsuarioAutenticado } from '../../auth/decorators/id-usuario-autenticado.decorator';

/**
 * Controlador: UsuarioController
 * Descripción:
 * Gestiona las solicitudes HTTP relacionadas con los usuarios
 * y delega su procesamiento al servicio correspondiente.
 *
 * Desarrollado por: Missael Apaza - Fecha: 11/11/2026
 */

@ApiTags('Seguridad / Usuario')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('usuarios')
export class UsuarioController {
  constructor(private readonly usuarioService: UsuarioService) {}

  /**
   * Registra un nuevo usuario.
   *
   * POST /usuarios
   */
  @Post()
  @ApiOperation({
    summary: 'Registrar usuario',
    description: 'Registra un nuevo usuario en el sistema.',
  })
  @ApiResponse({
    status: 201,
    description: 'Usuario registrado correctamente.',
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
    description: 'El username o correo electrónico ya existe.',
  })
  crear(@Body() dto: CreateUsuarioDto, @IdUsuarioAutenticado() userId: string) {
    return this.usuarioService.crear(dto, userId);
  }

  /**
   * Lista usuarios con filtros y paginación.
   *
   * GET /usuarios
   */
  @Get()
  @ApiOperation({
    summary: 'Listar usuarios',
    description:
      'Permite buscar, filtrar, ordenar y paginar los usuarios registrados.',
  })
  @ApiOkResponse({
    description: 'Listado de usuarios obtenido correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros de consulta inválidos.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado.',
  })
  listar(@Query() query: QueryUsuarioDto) {
    return this.usuarioService.listar(query);
  }

  /**
   * Busca un usuario por username.
   *
   * GET /usuarios/username/:username
   *
   * Se declara antes de la ruta genérica :id.
   */
  @Get('username/:username')
  @ApiOperation({
    summary: 'Buscar usuario por username',
    description: 'Obtiene un usuario mediante su nombre de usuario.',
  })
  @ApiParam({
    name: 'username',
    description: 'Nombre de usuario.',
    example: 'missael',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuario encontrado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuario no encontrado.',
  })
  buscarPorUsername(@Param('username') username: string) {
    return this.usuarioService.buscarPorUsername(username);
  }

  /**
   * Lista los usuarios activos de una sucursal.
   *
   * GET /usuarios/sucursal/:sucursalId
   *
   * Se declara antes de `:id` para que la ruta literal no sea
   * capturada por el parámetro genérico.
   */
  @Get('sucursal/:sucursalId')
  @ApiOperation({
    summary: 'Listar usuarios por sucursal',
    description:
      'Devuelve los usuarios activos asignados a una sucursal, con su ventanilla.',
  })
  @ApiParam({
    name: 'sucursalId',
    description: 'Identificador UUID de la sucursal.',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuarios de la sucursal obtenidos correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'Sucursal no encontrada.',
  })
  listarPorSucursal(@Param('sucursalId') sucursalId: string) {
    return this.usuarioService.listarPorSucursal(sucursalId);
  }

  /**
   * Busca un usuario por UUID.
   *
   * GET /usuarios/:id
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Obtener usuario por ID',
    description: 'Busca un usuario mediante su identificador UUID.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del usuario.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuario encontrado.',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuario no encontrado.',
  })
  obtenerPorId(@Param('id') id: string) {
    return this.usuarioService.buscarPorId(id);
  }

  /**
   * Actualiza los datos de un usuario.
   *
   * PATCH /usuarios/:id
   */
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar usuario',
    description: 'Modifica parcialmente los datos de un usuario.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del usuario.',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuario actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de actualización inválidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuario no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'El usuario está inactivo o existen datos duplicados.',
  })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateUsuarioDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.usuarioService.actualizar(id, dto, userId);
  }

  /**
   * Cambia el estado de un usuario.
   *
   * PATCH /usuarios/:id/estado
   */
  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado de usuario',
    description: 'Alterna el estado del usuario entre ACTIVO e INACTIVO.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del usuario.',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado del usuario actualizado correctamente.',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuario no encontrado.',
  })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.usuarioService.cambiarEstado(id, userId);
  }

  /**
   * Reasigna la sucursal y ventanilla de un usuario.
   *
   * PATCH /usuarios/:id/reasignar-ventanilla
   *
   * Pensado para supervisores. Solo cambia sucursal y ventanilla,
   * sin tocar credenciales, roles ni unidades organizacionales.
   */
  @Patch(':id/reasignar-ventanilla')
  @ApiOperation({
    summary: 'Reasignar sucursal y ventanilla de un usuario',
    description:
      'Actualiza únicamente la sucursal y la ventanilla del usuario. Operación orientada a supervisores.',
  })
  @ApiParam({
    name: 'id',
    description: 'Identificador UUID del usuario.',
  })
  @ApiResponse({
    status: 200,
    description: 'Ventanilla reasignada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o sucursal inactiva.',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuario no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'El usuario está inactivo.',
  })
  reasignarVentanilla(
    @Param('id') id: string,
    @Body() dto: ReasignarVentanillaDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.usuarioService.reasignarVentanilla(id, dto, userId);
  }
}
