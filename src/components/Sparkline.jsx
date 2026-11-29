import React from 'react';

/**
 * Línea pequeña de tendencia. `puntos`: [{ timestamp, price }] en orden.
 * `banda`: { desde, hasta } opcional para sombrear el rango P25–P75.
 */
export default function Sparkline({ puntos = [], banda = null, color = '#0F766E', alto = 48 }) {
  const valores = puntos.map((p) => p.price).filter((v) => Number.isFinite(v));
  if (valores.length < 2) return <div style={{ height: alto }} aria-hidden="true" />;

  const todos = banda ? [...valores, banda.desde, banda.hasta] : valores;
  const min = Math.min(...todos);
  const max = Math.max(...todos);
  const rango = max - min || 1;
  const ancho = 200;
  const y = (v) => (alto - 4) - ((v - min) / rango) * (alto - 8);
  const linea = valores
    .map((v, i) => `${(i / (valores.length - 1) * ancho).toFixed(1)},${y(v).toFixed(1)}`)
    .join(' ');

  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} className="block w-full" style={{ height: alto }} preserveAspectRatio="none" aria-hidden="true">
      {banda && (
        <rect x="0" y={y(banda.hasta)} width={ancho} height={Math.max(1, y(banda.desde) - y(banda.hasta))} fill="#0F766E" fillOpacity="0.08" />
      )}
      <polyline points={linea} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
