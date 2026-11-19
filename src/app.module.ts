import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { AuditoriaInterceptor } from './common/auditoria/auditoria.interceptor';
import { AuditoriaSubscriber } from './common/auditoria/auditoria.subscriber';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UfvModule } from './modules/catalogo/ufv/ufv.module';
import { RequisitoModule } from './modules/catalogo/requisito/requisito.module';
import { PersonaNaturalModule } from './modules/catalogo/persona-natural/persona-natural.module';
import { PersonaJuridicaModule } from './modules/catalogo/persona-juridica/persona-juridica.module';
import { InteresModule } from './modules/catalogo/interes/interes.module';
import { CalendarioModule } from './modules/catalogo/calendario/calendario.module';
import { CuentaBancariaModule } from './modules/catalogo/cuenta-bancaria/cuenta-bancaria.module';
import { DependenciaModule } from './modules/catalogo/dependencia/dependencia.module';
import { UsuarioModule } from './modules/seguridad/usuario/usuario.module';

import { RolModule } from './modules/seguridad/rol/rol.module';
import { PermisoModule } from './modules/seguridad/permiso/permiso.module';
import { ModuloModule } from './modules/seguridad/modulo/modulo.module';
import { UsuarioRolModule } from './modules/seguridad/usuario-rol/usuario-rol.module';
import { AuthModule } from './modules/auth/auth.module';
import { ApiTokensModule } from './modules/api-tokens/api-tokens.module';
import { BitacoraModule } from './modules/bitacora/bitacora.module';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { BancoModule } from './modules/catalogo/banco/banco.module';
import { TarifaModule } from './modules/arancel/tarifa/tarifa.module';
import { RequisitoModule as ArancelRequisitoModule } from './modules/arancel/requisito/requisito.module';
import { TipoTramiteCatalogoModule } from './modules/arancel/tipo-tramite-catalogo/tipo-tramite-catalogo.module';
import { ArancelGeneralModule } from './modules/arancel/arancel-general/arancel-general.module';
import { ArancelDetalleModule } from './modules/arancel/arancel-detalle/arancel-detalle.module';
import { ArancelRangoModule } from './modules/arancel/arancel-rango/arancel-rango.module';
import { EntregaTramiteModule } from './modules/tramite-vut/entrega-tramite/entrega-tramite.module';
import { CotizacionDetalleModule } from './modules/tramite-vut/cotizacion-detalle/cotizacion-detalle.module';
import { LiquidicacionDetalleModule } from './modules/tramite-vut/liquidicacion-detalle/liquidicacion-detalle.module';
import { RequisitoEntregadoModule } from './modules/tramite-vut/requisito-entregado/requisito-entregado.module';
import { SesionModule } from './modules/seguridad/sesion/sesion.module';
import { RolModuloPermisoModule } from './modules/seguridad/rol-modulo-permiso/rol-modulo-permiso.module';
import { LiquidacionModule } from './modules/tramite-vut/liquidacion/liquidacion.module';
import { CotizacionModule } from './modules/tramite-vut/cotizacion/cotizacion.module';
import { DerivacionModule } from './modules/tramite-vut/derivacion/derivacion.module';
import { PagoModule } from './modules/pago/pago/pago.module';
import { AplicacionPagoModule } from './modules/pago/aplicacion-pago/aplicacion-pago.module';
import { TramiteVutAdjuntosModule } from './modules/tramite-vut/tramite-vut-adjuntos/tramite-vut-adjuntos.module';
import { UnidadOrganizacionalModule } from './modules/seguridad/unidad-organizacional/unidad-organizacional.module';
import { TipoTramiteTributarioModule } from './modules/tributaria/tipo-tramite-tributario/tipo-tramite-tributario.module';
import { SubtipoTramiteModule } from './modules/tributaria/subtipo-tramite/subtipo-tramite.module';
import { RequisitoTributarioModule } from './modules/tributaria/requisito-tributario/requisito-tributario.module';
import { AlicuotaModule } from './modules/tributaria/alicuota/alicuota.module';
import { InmuebleModule } from './modules/tributaria/inmueble/inmueble.module';
import { MuebleModule } from './modules/tributaria/mueble/mueble.module';
import { TransmisionModule } from './modules/tributaria/transmision/transmision.module';
import { SujetoTransmisionModule } from './modules/tributaria/sujeto-transmision/sujeto-transmision.module';
import { RequisitoTransmisionModule } from './modules/tributaria/requisito-transmision/requisito-transmision.module';
import { CalculoTributarioModule } from './modules/tributaria/calculo-tributario/calculo-tributario.module';
import { TributarioAdjuntoModule } from './modules/tributaria/tributario-adjunto/tributario-adjunto.module';
import { TipoArancelModule } from './modules/arancel-prueba/tipo-arancel/tipo-arancel.module';
import { UnidadEjecutoraModule } from './modules/arancel-prueba/unidad-ejecutora/unidad-ejecutora.module';
import { ArancelDetalleModule as ArancelDetalleModulePrueba } from './modules/arancel-prueba/arancel-detalle/arancel-detalle.module';
import { ArancelRequisitoModule as ArancelRequisitoModulePrueba } from './modules/arancel-prueba/arancel-requisito/arancel-requisito.module';
import { ArancelGeneralModule as ArancelGeneralModulePrueba } from './modules/arancel-prueba/arancel-general/arancel-general.module';
import { ArancelTarifaModule } from './modules/arancel-prueba/arancel-tarifa/arancel-tarifa.module';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: +(process.env.DB_PORT ?? '5432'),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      autoLoadEntities: true,
      synchronize: true,
      subscribers: [AuditoriaSubscriber],
    }),
    UfvModule,
    RequisitoModule,
    PersonaNaturalModule,
    PersonaJuridicaModule,
    InteresModule,
    CalendarioModule,
    CuentaBancariaModule,
    DependenciaModule,
    UsuarioModule,
    RolModule,
    PermisoModule,
    ModuloModule,
    RolModuloPermisoModule,
    UsuarioRolModule,
    AuthModule,
    ApiTokensModule,
    BitacoraModule,
    HttpModule,
    BancoModule,
    TarifaModule,
    ArancelRequisitoModule,
    TipoTramiteCatalogoModule,
    ArancelGeneralModule,
    ArancelDetalleModule,
    ArancelRangoModule,
    EntregaTramiteModule,
    CotizacionDetalleModule,
    LiquidacionModule,
    CotizacionModule,
    DerivacionModule,
    LiquidicacionDetalleModule,
    RequisitoEntregadoModule,
    SesionModule,
    PagoModule,
    AplicacionPagoModule,
    TramiteVutAdjuntosModule,
    UnidadOrganizacionalModule,
    TipoTramiteTributarioModule,
    SubtipoTramiteModule,
    RequisitoTributarioModule,
    AlicuotaModule,
    InmuebleModule,
    MuebleModule,
    TransmisionModule,
    SujetoTransmisionModule,
    RequisitoTransmisionModule,
    CalculoTributarioModule,
    TributarioAdjuntoModule,
    TipoArancelModule,
    UnidadEjecutoraModule,
    ArancelTarifaModule,
    ArancelRequisitoModulePrueba,
    ArancelDetalleModulePrueba,
    ArancelGeneralModulePrueba,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditoriaInterceptor,
    },
  ],
})
export class AppModule {}
