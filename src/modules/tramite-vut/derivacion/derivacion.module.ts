import { Module } from '@nestjs/common';
import { DerivacionService } from './derivacion.service';
import { DerivacionController } from './derivacion.controller';
import { UnidadOrganizacionalModule } from 'src/modules/seguridad/unidad-organizacional/unidad-organizacional.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Derivacion } from './entities/derivacion.entity';
import { TramiteModule } from 'src/modules/tramite/tramite/tramite.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Derivacion]),
    UnidadOrganizacionalModule,
    TramiteModule,
  ],
  controllers: [DerivacionController],
  providers: [DerivacionService],
  exports: [DerivacionService],
})
export class DerivacionModule {}
