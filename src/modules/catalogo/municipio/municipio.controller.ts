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
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { CreateMunicipioDto } from './dto/create-municipio.dto';
import { QueryMunicipioDto } from './dto/query-municipio.dto';
import { UpdateMunicipioDto } from './dto/update-municipio.dto';
import {
  MunicipioMessageResponse,
  MunicipioResponse,
  ProvinciaMunicipioOpcion,
} from './interface/municipio-response.interface';
import { MunicipioService } from './municipio.service';

@ApiTags('Catálogos / Municipios')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('municipio')
export class MunicipioController {
  constructor(private readonly municipioService: MunicipioService) {}

  @Get('provincias')
  @ApiOperation({ summary: 'Listar provincias activas para el catálogo de municipios.' })
  listarProvincias(): Promise<ProvinciaMunicipioOpcion[]> {
    return this.municipioService.listarProvinciasActivas();
  }

  @Get('siguiente-codigo')
  @ApiOperation({ summary: 'Obtener el próximo código municipal para una provincia.' })
  @ApiParam({ name: 'provincia_id', description: 'UUID de la provincia.' })
  siguienteCodigo(
    @Query('provincia_id') provinciaId: string,
  ): Promise<{ codigo_municipio: string }> {
    return this.municipioService.obtenerSiguienteCodigo(provinciaId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar municipios con filtros y paginación.' })
  listar(@Query() query: QueryMunicipioDto): Promise<PaginatedResponse<MunicipioResponse>> {
    return this.municipioService.listar(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener el detalle de un municipio.' })
  @ApiParam({ name: 'id', description: 'Identificador UUID del municipio.' })
  @ApiResponse({ status: 404, description: 'Municipio no encontrado.' })
  buscarPorId(@Param('id') id: string): Promise<MunicipioResponse> {
    return this.municipioService.buscarPorId(id);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar un municipio.' })
  @ApiResponse({ status: 201, description: 'Municipio registrado correctamente.' })
  @ApiResponse({ status: 409, description: 'El código municipal ya está registrado.' })
  crear(
    @Body() dto: CreateMunicipioDto,
    @IdUsuarioAutenticado() usuarioId: string,
  ): Promise<MunicipioMessageResponse> {
    return this.municipioService.crear(dto, usuarioId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un municipio activo.' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateMunicipioDto,
    @IdUsuarioAutenticado() usuarioId: string,
  ): Promise<MunicipioMessageResponse> {
    return this.municipioService.actualizar(id, dto, usuarioId);
  }

  @Patch(':id/estado')
  @ApiOperation({ summary: 'Activar o inactivar un municipio.' })
  cambiarEstado(
    @Param('id') id: string,
    @IdUsuarioAutenticado() usuarioId: string,
  ): Promise<MunicipioMessageResponse> {
    return this.municipioService.cambiarEstado(id, usuarioId);
  }
}
