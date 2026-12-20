import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CalculoTributario } from './entities/calculo-tributario.entity';
import { Transmision } from '../transmision/entities/transmision.entity';
import { Alicuota } from '../alicuota/entities/alicuota.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { CalculoTributarioController } from './calculo-tributario.controller';
import { CalculoTributarioService } from './calculo-tributario.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Ufv } from 'src/modules/catalogo/ufv/entities/ufv.entity';
import { Calendario } from 'src/modules/catalogo/calendario/entities/calendario.entity';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { SujetoTransmision } from '../sujeto-transmision/entities/sujeto-transmision.entity';
import { ProformaTributariaPdfBuilder } from './proforma/proforma-tributaria-pdf.builder';
import { ProformaHtmlBuilder } from './proforma/proforma-html.builder';
import { ProformaService } from './proforma/proforma.service';
import { Formulario01PdfService } from './formulario/puntos/formulario-01-pdf.service';
import { Formulario02PdfService } from './formulario/puntos/formulario-02-pdf.service';
import { FormularioDeclaracionHtmlBuilder } from './formulario/dibujo/formulario-declaracion-html.builder';
import { FormularioDeclaracionPdfBuilder } from './formulario/dibujo/formulario-declaracion-pdf.builder';
import { FormularioDeclaracionService } from './formulario/formulario-declaracion.service';
import { CuentaBancaria } from 'src/modules/catalogo/cuenta-bancaria/entities/cuenta-bancaria.entity';
import { FormularioHtmlPdfService } from './formulario/dibujo/formulario-html-pdf.service';

/**
 * Módulo: Tributaria - Cálculo Tributario
 * Archivo: calculo-tributario.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      CalculoTributario,
      Transmision,
      Alicuota,
      SubtipoTramite,
      Usuario,
      Ufv,
      Calendario,
      Pago,
      SujetoTransmision,
      CuentaBancaria,
    ]),
  ],
  controllers: [CalculoTributarioController],
  providers: [
    CalculoTributarioService,
    ProformaTributariaPdfBuilder,
    ProformaHtmlBuilder,
    ProformaService,
    Formulario01PdfService,
    Formulario02PdfService,
    FormularioDeclaracionHtmlBuilder,
    FormularioDeclaracionPdfBuilder,
    FormularioDeclaracionService,
    FormularioHtmlPdfService,
  ],
  exports: [CalculoTributarioService, FormularioDeclaracionService],
})
export class CalculoTributarioModule {}
