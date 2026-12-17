import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { QueryTramiteDto } from 'src/modules/tramite/tramite/dto/query-tramite.dto';
import { TramiteService } from 'src/modules/tramite/tramite/tramite.service';
import { CrearNuevaLiquidacionVutDto } from './dto/crear-nueva-liquidacion-vut.dto';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';

@ApiTags('Trámites VUT / Ingresos')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tramite-vut/ingresos')
export class IngresoTramiteController {
  constructor(private readonly tramiteService: TramiteService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar atenciones VUT',
    description:
      'Consulta los trámites que tienen un ingreso activo en tramite_vut.ingreso_tramite.',
  })
  listar(
    @Query() query: QueryTramiteDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tramiteService.listarVut(query, userId);
  }

  @Get(':tramiteId/nueva-liquidacion/disponibles')
  @ApiOperation({
    summary: 'Consultar si el trámite admite una nueva liquidación',
    description:
      'Devuelve si el trámite concluido tiene aranceles secundarios u opcionales disponibles para iniciar otra liquidación.',
  })
  disponiblesNuevaLiquidacion(@Param('tramiteId') tramiteId: string) {
    return this.tramiteService.contarNuevaLiquidacionDisponibles(tramiteId);
  }

  @Post(':tramiteId/nueva-liquidacion')
  @ApiOperation({
    summary: 'Iniciar una liquidación adicional para un trámite VUT concluido',
    description:
      'Crea un nuevo ingreso del mismo trámite usando un arancel secundario u opcional del servicio originalmente seleccionado.',
  })
  crearNuevaLiquidacion(
    @Param('tramiteId') tramiteId: string,
    @Body() dto: CrearNuevaLiquidacionVutDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.tramiteService.crearNuevaLiquidacionVut(
      tramiteId,
      dto.arancel_detalle_id,
      userId,
    );
  }
}