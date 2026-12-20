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
import { CalendarioModule } from './modules/catalogo/calendario/calendario.module';
import { CuentaBancariaModule } from './modules/catalogo/cuenta-bancaria/cuenta-bancaria.module';
import { UsuarioModule } from './modules/seguridad/usuario/usuario.module';

import { RolModule } from './modules/seguridad/rol/rol.module';
import { PermisoModule } from './modules/seguridad/permiso/permiso.module';
import { ModuloModule } from './modules/seguridad/modulo/modulo.module';
import { UsuarioRolModule } from './modules/seguridad/usuario-rol/usuario-rol.module';
import { UsuarioUnidadOrganizacionalModule } from './modules/seguridad/usuario-unidad-organizacional/usuario-unidad-organizacional.module';
import { AuthModule } from './modules/auth/auth.module';
import { ApiTokensModule } from './modules/api-tokens/api-tokens.module';
import { BitacoraModule } from './modules/bitacora/bitacora.module';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { join } from 'path';
import { BancoModule } from './modules/catalogo/banco/banco.module';
import { SucursalModule } from './modules/catalogo/sucursal/sucursal.module';
import { ArancelTarifaModule } from './modules/arancel/arancel-tarifa/arancel-tarifa.module';
import { ArancelRequisitoModule } from './modules/arancel/arancel-requisito/arancel-requisito.module';
import { TipoArancelModule } from './modules/arancel/tipo-arancel/tipo-arancel.module';
import { ArancelGeneralModule } from './modules/arancel/arancel-general/arancel-general.module';
import { ArancelDetalleModule } from './modules/arancel/arancel-detalle/arancel-detalle.module';
import { UnidadEjecutoraModule } from './modules/arancel/unidad-ejecutora/unidad-ejecutora.module';
import { SesionModule } from './modules/seguridad/sesion/sesion.module';
import { RolModuloPermisoModule } from './modules/seguridad/rol-modulo-permiso/rol-modulo-permiso.module';
import { PagoModule } from './modules/pago/pago/pago.module';
import { PagoQrModule } from './modules/pago/pago-qr/pago-qr.module';
import { TramiteVutSchemaModule } from './modules/tramite-vut/tramite-vut-schema.module';
import { TipoTramiteModule } from './modules/tramite/tipo-tramite/tipo-tramite.module';
import { TramiteModule } from './modules/tramite/tramite/tramite.module';
import { UnidadOrganizacionalModule } from './modules/seguridad/unidad-organizacional/unidad-organizacional.module';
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
import { RequisitoEntregadoModule } from './modules/tramite-vut/requisito-entregado/requisito-entregado.module';
import { AtencionLiquidacionModule } from './modules/tramite-vut/liquidacion/atencion-liquidacion.module';
import { TramiteVutAdjuntosModule } from './modules/tramite-vut/tramite-vut-adjuntos/tramite-vut-adjuntos.module';
import { ArancelCalculoModule } from './modules/arancel/arancel-calculo/arancel-calculo.module';
import { ArancelCalculoDetallesModule } from './modules/arancel/arancel-calculo-detalles/arancel-calculo-detalles.module';
import { TramitePersonaModule } from './modules/tramite/tramite-persona/tramite-persona.module';
import { MunicipioModule } from './modules/catalogo/municipio/municipio.module';
import { ReportesModule } from './modules/reportes/reportes.module';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Resolver el .env del backend aunque Nest se inicie desde el root.
      envFilePath: join(__dirname, '..', '.env'),
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: +(process.env.DB_PORT ?? '5432'),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      autoLoadEntities: true,
      synchronize: false,
      subscribers: [AuditoriaSubscriber],
    }),
    UfvModule,
    RequisitoModule,
    PersonaNaturalModule,
    PersonaJuridicaModule,
    CalendarioModule,
    CuentaBancariaModule,
    UsuarioModule,
    RolModule,
    PermisoModule,
    ModuloModule,
    RolModuloPermisoModule,
    UsuarioRolModule,
    UsuarioUnidadOrganizacionalModule,
    AuthModule,
    ApiTokensModule,
    BitacoraModule,
    HttpModule,
    BancoModule,
    SucursalModule,
    MunicipioModule,
    ArancelTarifaModule,
    ArancelRequisitoModule,
    TipoArancelModule,
    ArancelGeneralModule,
    ArancelDetalleModule,
    UnidadEjecutoraModule,
    TipoTramiteModule,
    TramiteModule,
    TramitePersonaModule,
    TramiteVutSchemaModule,
    RequisitoEntregadoModule,
    AtencionLiquidacionModule,
    TramiteVutAdjuntosModule,
    SesionModule,
    PagoModule,
    PagoQrModule,
    UnidadOrganizacionalModule,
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
    ArancelCalculoModule,
    ArancelCalculoDetallesModule,
    ReportesModule,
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
