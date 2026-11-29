import React from 'react';
import { calcularCompraCacao } from '../lib/compraCacao';
import { mostrarMillones, mostrarNumero } from '../lib/formato';

/**
 * Capital requerido según el precio de bolsa, frente a la caja disponible.
 * Franja verde: precios con los que la caja alcanza. Franja amarilla: P25–P75.
 * El capital es lineal en la bolsa, así que basta con dos puntos de la recta.
 */
export default function CurvaCapital({ configuracion, calidades, precioActual, caja, bolsaMaxima, percentil25, percentil75 }) {
  if (!precioActual || !Number.isFinite(caja)) return null;

  const desde = Math.max(0, Math.floor(precioActual * 0.6 / 500) * 500);
  const hasta = Math.ceil(precioActual * 1.4 / 500) * 500;
  const capitalEn = (bolsa) => calcularCompraCacao(configuracion, calidades, bolsa, null).capitalRequerido;
  const c0 = capitalEn(desde);
  const c1 = capitalEn(hasta);
  const cHoy = capitalEn(precioActual);
  if (![c0, c1, cHoy].every(Number.isFinite)) return null;

  const W = 560;
  const H = 230;
  const izq = 44;
  const der = 550;
  const arriba = 12;
  const abajo = 190;
  const maxY = Math.max(c1, caja) * 1.1;
  const x = (b) => izq + (b - desde) / (hasta - desde) * (der - izq);
  const y = (c) => abajo - Math.max(0, c) / maxY * (abajo - arriba);
  const recorte = (v) => Math.max(izq, Math.min(der, v));
  const yCaja = y(caja);
  const finVerde = recorte(x(bolsaMaxima ?? desde));
  const hayBanda = Number.isFinite(percentil25) && Number.isFinite(percentil75);

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img"
        aria-label={`Capital requerido según la bolsa. Hoy ${mostrarMillones(cHoy)} con la bolsa en US$ ${mostrarNumero(precioActual, { maximumFractionDigits: 0 })}; caja ${mostrarMillones(caja)}.`}>
        {hayBanda && (
          <rect x={recorte(x(percentil25))} y={arriba} width={Math.max(0, recorte(x(percentil75)) - recorte(x(percentil25)))}
            height={abajo - arriba} fill="#E0A21A" fillOpacity="0.12" />
        )}
        <rect x={izq} y={arriba} width={Math.max(0, finVerde - izq)} height={abajo - arriba} fill="#1F9D74" fillOpacity="0.08" />
        <path d={`M${izq} ${abajo}H${der}M${izq} ${arriba}V${abajo}`} stroke="#D3DDE3" />
        <path d={`M${izq} ${yCaja.toFixed(1)}H${der}`} stroke="#0F766E" strokeWidth="2" strokeDasharray="6 5" />
        <text x={der - 4} y={yCaja - 6} textAnchor="end" fontSize="11" fill="#0B5D56">Caja {mostrarMillones(caja)}</text>
        <path d={`M${izq} ${y(c0).toFixed(1)}L${der} ${y(c1).toFixed(1)}`} fill="none" stroke="#14212B" strokeWidth="2.5" />
        <circle cx={x(precioActual)} cy={y(cHoy)} r="7" fill={cHoy > caja ? '#D94A2B' : '#1F9D74'} stroke="#fff" strokeWidth="2.5" />
        <text x={x(precioActual)} y={y(cHoy) - 12} textAnchor="middle" fontSize="11" fontWeight="600" fill="#14212B">Hoy</text>
        <text x={izq} y={H - 18} fontSize="11" fill="#5A6B78">US$ {mostrarNumero(desde, { maximumFractionDigits: 0 })}</text>
        {hayBanda && (
          <text x={(recorte(x(percentil25)) + recorte(x(percentil75))) / 2} y={H - 18} textAnchor="middle" fontSize="11" fill="#8A5A06">P25–P75</text>
        )}
        <text x={der} y={H - 18} textAnchor="end" fontSize="11" fill="#5A6B78">US$ {mostrarNumero(hasta, { maximumFractionDigits: 0 })}</text>
      </svg>
      <figcaption className="text-xs text-slate-500">
        Verde: precios de bolsa con los que la caja alcanza. Amarillo: rango normal del precio (P25–P75).
      </figcaption>
    </figure>
  );
}
