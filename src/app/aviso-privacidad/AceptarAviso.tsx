'use client';

import { useState } from 'react';

export function AceptarAviso({ version }: { version: string }) {
  const [pendiente, establecerPendiente] = useState(false);
  const [error, establecerError] = useState('');

  async function aceptar() {
    establecerPendiente(true);
    establecerError('');
    try {
      const respuesta = await fetch('/api/aviso-privacidad', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version }),
      });
      const resultado = await respuesta.json();
      if (!respuesta.ok) throw new Error(resultado.error);
      window.location.assign(resultado.destino);
    } catch (fallo) {
      establecerError((fallo as Error).message || 'No se pudo conectar con el servidor.');
      establecerPendiente(false);
    }
  }

  return (
    <>
      <button type="button" className="boton-primario" onClick={aceptar} disabled={pendiente}>
        {pendiente ? 'Guardando…' : 'Acepto el aviso'}
      </button>
      {error && <p role="alert" className="acceso-error">{error}</p>}
    </>
  );
}
