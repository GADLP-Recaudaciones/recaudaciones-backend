import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IdUsuarioAutenticado } from 'src/modules/auth/decorators/id-usuario-autenticado.decorator';
import { PagoQrService } from './pago-qr.service';
import { GenerarPagoQrDto } from './dto/generar-pago-qr.dto';

/**
 * Controller del Pago QR (DEMO).
 *
 * AISLADO: no modifica PagoController.
 * Para eliminar: borrar esta carpeta + quitar el módulo en app.module.ts.
 */
@ApiTags('Pagos - QR (DEMO)')
@Controller('pagos/qr')
export class PagoQrController {
  constructor(private readonly service: PagoQrService) {}

  @Post('generar')
  @ApiBearerAuth('JWT')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({
    summary:
      'Generar un pago QR en modo DEMO (no genera transacción bancaria real).',
  })
  generar(
    @Body() dto: GenerarPagoQrDto,
    @IdUsuarioAutenticado() userId: string,
  ) {
    return this.service.generarQr(dto, userId);
  }

  /**
   * Ruta PÚBLICA: la llama el celular al escanear el QR.
   * Seguridad: header x-simulacion-secret + expiración del QR.
   * No requiere JWT.
   */
  @Post(':referencia/confirmar')
  @ApiOperation({
    summary:
      'Confirmar el pago QR (DEMO). Requiere header x-simulacion-secret.',
  })
  confirmar(
    @Param('referencia') referencia: string,
    @Headers('x-simulacion-secret') secreto: string | undefined,
  ) {
    return this.service.confirmarQr(referencia, secreto);
  }
}