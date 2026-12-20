import { Module } from '@nestjs/common';
import { TramiteService } from './tramite.service';
import { TramiteController } from './tramite.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tramite } from './entities/tramite.entity';
import { TipoTramite } from '../tipo-tramite/entities/tipo-tramite.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';
import { IngresoTramite } from 'src/modules/tramite-vut/ingreso-tramite/entities/ingreso-tramite.entity';
import { ArancelDetalle } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle.entity';
import { ArancelRequisito } from 'src/modules/arancel/arancel-requisito/entities/arancel-requisito.entity';
import { RequisitoEntregado } from 'src/modules/tramite-vut/requisito-entregado/entities/requisito-entregado.entity';
import { TramiteAdjunto } from 'src/modules/tramite-vut/tramite-vut-adjuntos/entities/tramite-vut-adjunto.entity';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { IngresoTramiteController } from 'src/modules/tramite-vut/ingreso-tramite/ingreso-tramite.controller';
import { ArancelDetalleRelacion } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle-relacion.entity';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { LiquidacionDetalle } from 'src/modules/tramite-vut/liquidicacion-detalle/entities/liquidicacion-detalle.entity';
import { UsuarioRol } from 'src/modules/seguridad/usuario-rol/entities/usuario-rol.entity';
import { TramitePersona } from '../tramite-persona/entities/tramite-persona.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Tramite,
      TipoTramite,
      PersonaNatural,
      PersonaJuridica,
      IngresoTramite,
      ArancelDetalle,
      ArancelRequisito,
      RequisitoEntregado,
      TramiteAdjunto,
      Pago,
      ArancelDetalleRelacion,
      Liquidacion,
      UsuarioRol,
      LiquidacionDetalle,
      TramitePersona,
    ]),
  ],
  controllers: [TramiteController, IngresoTramiteController],
  providers: [TramiteService],
  exports: [TramiteService],
})
export class TramiteModule {}
