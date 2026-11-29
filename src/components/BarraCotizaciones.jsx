import React, { useEffect, useState } from 'react';
import { getPrecioCacaoMercado } from '../lib/dataService';
import { mostrarNumero, mostrarPorcentaje } from '../lib/formato';

const REFRESCO_MS = 5 * 60 * 1000;

function Variacion({ valor }) {
  if (valor === null || !Number.isFinite(valor)) return null;
  // Para quien compra, que el precio suba es la mala noticia.
  const sube = valor > 0;
  return (
    <span className={`text-xs font-semibold ${sube ? 'text-rose-700' : 'text-emerald-700'}`}>
      {sube ? '▲' : '▼'} {mostrarPorcentaje(Math.abs(valor))}
    </span>
  );
}

function Dato({ etiqueta, valor, variacion = null }) {
  return (
    <div className="flex shrink-0 items-baseline gap-2 tabular-nums">
      <span className="text-xs text-slate-500">{etiqueta}</span>
      <span className="text-sm font-semibold text-tinta">{valor}</span>
      <Variacion valor={variacion} />
    </div>
  );
}

/** Cotizaciones de referencia en la barra superior: Nueva York, Londres y TRM oficial. */
export default function BarraCotizaciones() {
  const [datos, setDatos] = useState(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let vivo = true;
    const cargar = () => getPrecioCacaoMercado({ includeTrm: true })
      .then((r) => { if (vivo) { setDatos(r); setFallo(false); } })
      .catch(() => { if (vivo) setFallo(true); });
    cargar();
    const timer = window.setInterval(cargar, REFRESCO_MS);
    return () => { vivo = false; window.clearInterval(timer); };
  }, []);

  if (fallo && !datos) {
    return <p className="truncate text-xs text-slate-500">Cotizaciones no disponibles por ahora.</p>;
  }
  if (!datos) {
    return <div className="h-4 w-72 animate-pulse rounded bg-slate-200" aria-label="Cargando cotizaciones" />;
  }

  const puntos = datos.points || [];
  const ultimo = puntos[puntos.length - 1]?.price;
  const anterior = puntos[puntos.length - 2]?.price;
  const variacionNy = ultimo && anterior ? (ultimo - anterior) / anterior * 100 : null;
  const londres = datos.londres && !datos.londres.error ? datos.londres : null;

  return (
    <div className="flex min-w-0 items-center gap-6 overflow-x-auto">
      <Dato
        etiqueta="Nueva York"
        valor={`US$ ${mostrarNumero(datos.quote?.price, { maximumFractionDigits: 0 })} /t`}
        variacion={variacionNy}
      />
      {londres && <Dato etiqueta="Londres" valor={`£ ${mostrarNumero(londres.gbpT, { maximumFractionDigits: 0 })} /t`} />}
      {datos.trm?.value && <Dato etiqueta="TRM oficial" valor={`$ ${mostrarNumero(datos.trm.value, { maximumFractionDigits: 2 })}`} />}
    </div>
  );
}
