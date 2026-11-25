import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { QueryTramiteDto } from 'src/modules/tramite/tramite/dto/query-tramite.dto';
import { TramiteService } from 'src/modules/tramite/tramite/tramite.service';

@ApiTags('Trámites VUT / Ingresos')
@ApiBearerAuth('JWT')
@UseGuards(AuthGuard('jwt'))
@Controller('tramite-vut/ingresos')
export class IngresoTramiteController {
  constructor(private readonly tramiteService: TramiteService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar atenciones VUT',
    description: 'Consulta los trámites que tienen un ingreso activo en tramite_vut.ingreso_tramite.',
  })
  listar(@Query() query: QueryTramiteDto) {
    return this.tramiteService.listarVut(query);
  }
}
