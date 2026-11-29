import React, { useId, useState } from 'react';
import { Info } from 'lucide-react';

/**
 * Explicación corta junto a un dato o campo. Reemplaza los párrafos largos:
 * se abre al pasar el mouse, al enfocar con teclado o al tocar.
 */
export default function InfoTip({ texto, etiqueta = 'Más información' }) {
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-flex align-middle">
      <button
        type="button"
        aria-label={etiqueta}
        aria-describedby={abierto ? id : undefined}
        onClick={() => setAbierto((v) => !v)}
        onMouseEnter={() => setAbierto(true)}
        onMouseLeave={() => setAbierto(false)}
        onFocus={() => setAbierto(true)}
        onBlur={() => setAbierto(false)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-400 hover:text-marca-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-marca-600"
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      {abierto && (
        <span
          id={id}
          role="tooltip"
          className="absolute left-1/2 top-full z-30 mt-1 w-64 -translate-x-1/2 rounded-lg bg-tinta px-3 py-2 text-left text-xs font-normal normal-case leading-relaxed tracking-normal text-white shadow-lg"
        >
          {texto}
        </span>
      )}
    </span>
  );
}
