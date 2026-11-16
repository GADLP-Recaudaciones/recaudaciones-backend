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

import { ArancelGeneralService } from './arancel-general.service';
import { CreateArancelGeneralDto } from './dto/create-arancel-general.dto';
import { QueryArancelGeneralDto } from './dto/query-arancel-general.dto';
import { UpdateArancelGeneralDto } from './dto/update-arancel-general.dto';

import {
  ArancelGeneralMessageResponse,
  ArancelGeneralResponse,
} from './interface/arancel-general-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Arancel / Generales')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('arancel-general')
export class ArancelGeneralController {
  constructor(private readonly arancelGeneralService: ArancelGeneralService) {}

  @Post()
  @ApiOperation({
    summary: 'Crear arancel general',
    description: 'Registra un nuevo arancel general.',
  })
  @ApiResponse({
    status: 201,
    description: 'Arancel general creado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  crear(
    @Body() dto: CreateArancelGeneralDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<ArancelGeneralMessageResponse> {
    return this.arancelGeneralService.crear(dto, userId);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar aranceles generales',
    description:
      'Obtiene los aranceles generales de forma paginada y permite aplicar filtros.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de aranceles generales obtenido correctamente.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  listar(
    @Query() query: QueryArancelGeneralDto,
  ): Promise<PaginatedResponse<ArancelGeneralResponse>> {
    return this.arancelGeneralService.listar(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Buscar arancel general por ID',
    description: 'Obtiene la información de un arancel general específico.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del arancel general.',
    type: String,
    format: 'uuid',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Arancel general encontrado.',
  })
  @ApiResponse({
    status: 400,
    description: 'El ID proporcionado no es un UUID válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Arancel general no encontrado.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  buscarPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ArancelGeneralResponse> {
    return this.arancelGeneralService.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar arancel general',
    description: 'Actualiza la información de un arancel general existente.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del arancel general.',
    type: String,
    format: 'uuid',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Arancel general actualizado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o UUID incorrecto.',
  })
  @ApiResponse({
    status: 404,
    description: 'Arancel general no encontrado.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateArancelGeneralDto,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<ArancelGeneralMessageResponse> {
    return this.arancelGeneralService.actualizar(id, dto, userId);
  }

  @Patch(':id/estado')
  @ApiOperation({
    summary: 'Cambiar estado del arancel general',
    description:
      'Cambia el estado del arancel general identificado por su UUID.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del arancel general.',
    type: String,
    format: 'uuid',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @ApiResponse({
    status: 200,
    description: 'Estado del arancel general cambiado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El UUID proporcionado no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Arancel general no encontrado.',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado.',
  })
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @IdUsuarioAutenticado() userId: string,
  ): Promise<ArancelGeneralMessageResponse> {
    return this.arancelGeneralService.cambiarEstado(id, userId);
  }
}
