import { BadRequestException } from '@nestjs/common';

type DatosTitular = {
  persona_natural_id?: string | null;
  persona_juridica_id?: string | null;
};

export function validarTitular(datos: DatosTitular): void {
  const tieneNatural = !!datos.persona_natural_id;
  const tieneJuridica = !!datos.persona_juridica_id;
  if (tieneNatural === tieneJuridica) {
    throw new BadRequestException(
      'Debe registrar un titular natural o jurídico, pero no ambos.',
    );
  }
}
