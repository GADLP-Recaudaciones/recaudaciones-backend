import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { CalculoTributario } from '../entities/calculo-tributario.entity';
import { Transmision } from '../../transmision/entities/transmision.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { CuentaBancaria } from 'src/modules/catalogo/cuenta-bancaria/entities/cuenta-bancaria.entity';
import { ProformaTributariaPdfBuilder } from './proforma-tributaria-pdf.builder';
import { ProformaHtmlBuilder } from './proforma-html.builder';
import {
  CuentaBancariaProforma,
  DatosProformaPdf,
} from './proforma-tributaria-pdf.types';
import { fechaFormatoBoliviano } from '../util/formulario-fechas.util';
import { numeroEnLetras } from '../util/formulario-numero-letras.util';

@Injectable()
export class ProformaService {
  constructor(
    @InjectRepository(CalculoTributario)
    private readonly calculoRepository: Repository<CalculoTributario>,
    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    @InjectRepository(CuentaBancaria)
    private readonly cuentaBancariaRepository: Repository<CuentaBancaria>,
    private readonly proformaPdfBuilder: ProformaTributariaPdfBuilder,
    private readonly proformaHtmlBuilder: ProformaHtmlBuilder,
  ) {}

  async generarHtml(transmisionId: string): Promise<string> {
    const datos = await this.obtenerDatos(transmisionId);
    return this.proformaHtmlBuilder.construir(datos);
  }

  async generarPdf(
    transmisionId: string,
    idUsuario: string,
  ): Promise<{ numero: string; buffer: Buffer }> {
    const datos = await this.obtenerDatos(transmisionId, idUsuario);
    const buffer = await this.proformaPdfBuilder.construir(datos);
    return { numero: datos.numero, buffer };
  }

  private async obtenerDatos(
    transmisionId: string,
    idUsuario?: string,
  ): Promise<DatosProformaPdf> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: transmisionId, estado: 'ACTIVO', deletedAt: IsNull() },
      relations: {
        tramite: {
          personas: { persona_natural: true, persona_juridica: true },
          tipo_tramite: true,
        },
        subtipo_tramite: true,
        inmueble: true,
        mueble: true,
      },
    });
    if (!transmision)
      throw new NotFoundException('No se encontró la liquidación tributaria.');

    const calculo = await this.calculoRepository.findOne({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: { usuario: true },
      order: { fecha_calculo: 'DESC' },
    });
    if (!calculo)
      throw new BadRequestException(
        'Calcule la liquidación antes de generar la proforma.',
      );

    let responsable = '—';
    if (idUsuario) {
      const usuarioResponsable = await this.usuarioRepository.findOne({
        where: { id: idUsuario, estado: 'ACTIVO', deletedAt: IsNull() },
      });
      responsable = usuarioResponsable
        ? [
            usuarioResponsable.nombres,
            usuarioResponsable.apellidoPaterno,
            usuarioResponsable.apellidoMaterno,
          ]
            .filter(Boolean)
            .join(' ')
        : '—';
    }

    const titular =
      transmision.tramite.personas?.find(
        (p) => p.titular && p.estado === 'ACTIVO' && !p.deleted_at,
      ) ?? null;
    const personaNatural = titular?.persona_natural ?? null;
    const personaJuridica = titular?.persona_juridica ?? null;

    const nombre = personaNatural
      ? [
          personaNatural.nombres,
          personaNatural.apellido_paterno,
          personaNatural.apellido_materno,
        ]
          .filter(Boolean)
          .join(' ')
      : (personaJuridica?.razon_social ?? '—');
    const documento = personaNatural
      ? `${personaNatural.tipo_documento} ${personaNatural.numero_documento}${personaNatural.complemento ? `-${personaNatural.complemento}` : ''} ${personaNatural.expedido ?? ''}`.trim()
      : `NIT ${personaJuridica?.nit ?? '—'}`;
    const domicilio =
      personaNatural?.domicilio ?? personaJuridica?.domicilio ?? '—';
    const bien = transmision.inmueble
      ? {
          area:
            transmision.inmueble.zona ?? transmision.inmueble.localidad ?? '—',
          tipo: transmision.inmueble.tipo_inmueble ?? 'Inmueble',
          direccion: transmision.inmueble.direccion ?? '—',
        }
      : transmision.mueble
        ? {
            area: '—',
            tipo: transmision.mueble.tipo_bien,
            direccion:
              [
                transmision.mueble.marca,
                transmision.mueble.modelo,
                transmision.mueble.placa,
              ]
                .filter(Boolean)
                .join(' · ') || transmision.mueble.descripcion,
          }
        : { area: '—', tipo: '—', direccion: '—' };
    const total = Number(calculo.total_pagar) || 0;
    const centavos = (Math.round(total * 100) % 100)
      .toString()
      .padStart(2, '0');
    const valorUfv = String(
      calculo.parametros_aplicados.ufv_valor_liquidacion ?? '—',
    );
    const titulo = /SUCES|HERENCIA|LEG[IÍ]TIMA/i.test(
      transmision.subtipo_tramite.nombre,
    )
      ? 'PROFORMA DE IMPUESTO DEPARTAMENTAL A LAS SUCESIONES GRATUITAS DE BIENES'
      : 'PROFORMA DE IMPUESTO DEPARTAMENTAL A LAS TRANSFERENCIAS';

    const unidadOrganizacionalId =
      transmision.tramite.tipo_tramite?.unidad_organizacional_id ?? null;

    let cuentaBancaria: CuentaBancariaProforma | null = null;

    if (unidadOrganizacionalId) {
      const cuenta = await this.cuentaBancariaRepository.findOne({
        where: {
          unidad_organizacional_id: unidadOrganizacionalId,
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
        relations: { banco: true },
        order: { createdAt: 'ASC' },
      });

      if (cuenta) {
        cuentaBancaria = {
          banco: cuenta.banco?.nombre ?? '—',
          nro_cuenta: cuenta.nro_cuenta,
          nombre_cuenta: cuenta.nombre_cuenta,
          tipo: cuenta.tipo,
        };
      }
    }

    return {
      numero: transmision.tramite.nro_tramite,
      numeroLiquidacion: transmision.nro_liquidacion ?? '',
      titulo,
      fechaLiquidacion: fechaFormatoBoliviano(
        transmision.fecha_liquidacion ?? calculo.fecha_calculo,
      ),
      fechaHecho: fechaFormatoBoliviano(transmision.fecha_hecho_generador),
      valorUfv,
      usuario: calculo.usuario?.username ?? '—',
      titular: { nombre, documento, domicilio },
      bien,
      totalPagar: total,
      totalEnLetras: numeroEnLetras(total),
      centavos,
      responsable,
      cuentaBancaria,
    };
  }
}
