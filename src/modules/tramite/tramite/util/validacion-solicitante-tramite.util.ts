import { BadRequestException } from '@nestjs/common';

type DatosSolicitante = {
  solicitante_natural_id?: string | null;
  solicitante_juridica_id?: string | null;
};

export function validarSolicitante(datos: DatosSolicitante): void {
  const tieneNatural = !!datos.solicitante_natural_id;
  const tieneJuridica = !!datos.solicitante_juridica_id;

  if (tieneNatural === tieneJuridica) {
    throw new BadRequestException(
      'Debe registrar un solicitante natural o jurídico, pero no ambos',
    );
  }
}
