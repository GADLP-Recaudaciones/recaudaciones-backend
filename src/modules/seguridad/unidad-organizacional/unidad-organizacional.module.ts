import { Module } from '@nestjs/common';
import { UnidadOrganizacionalService } from './unidad-organizacional.service';
import { UnidadOrganizacionalController } from './unidad-organizacional.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UnidadOrganizacional } from './entities/unidad-organizacional.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UnidadOrganizacional])],
  controllers: [UnidadOrganizacionalController],
  providers: [UnidadOrganizacionalService],
})
export class UnidadOrganizacionalModule {}
