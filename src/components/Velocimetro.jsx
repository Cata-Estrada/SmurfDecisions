import React, { useEffect, useState } from 'react';

// Medidor de la ventana de compra. Las tres zonas son los colores del semáforo
// de la regla vigente (verde, amarillo, rojo). Dentro de cada zona la aguja se
// corre según la presión: precio más alto y caja más corta la empujan a la derecha.
const CX = 150;
const CY = 150;
const R = 120;

const ZONAS = [
  { color: 'verde', desde: 180, hasta: 120, trazo: '#1F9D74', etiqueta: 'Favorable' },
  { color: 'amarillo', desde: 120, hasta: 60, trazo: '#E0A21A', etiqueta: 'Con cautela' },
  { color: 'rojo', desde: 60, hasta: 0, trazo: '#D94A2B', etiqueta: 'Alerta' }
];

const PESO_NIVEL = { bajo: 0, medio: 1, alto: 2 };
const PESO_COBERTURA = { holgada: 0, ajustada: 1, deficit: 2 };

function punto(angulo, radio = R) {
  const rad = angulo * Math.PI / 180;
  return [CX + radio * Math.cos(rad), CY - radio * Math.sin(rad)];
}

function arco(desde, hasta) {
  const [x1, y1] = punto(desde - 3);
  const [x2, y2] = punto(hasta + 3);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/** Ángulo de la aguja (180 = izquierda, 0 = derecha). */
export function anguloAguja(semaforo, nivelPrecio, cobertura) {
  const zona = ZONAS.find((z) => z.color === semaforo);
  if (!zona) return 90;
  const presion = (PESO_NIVEL[nivelPrecio] ?? 1) + (PESO_COBERTURA[cobertura] ?? 1); // 0 a 4
  const centro = (zona.desde + zona.hasta) / 2;
  return centro - (presion - 2) * 10;
}

export default function Velocimetro({ semaforo, nivelPrecio, cobertura, titulo }) {
  const objetivo = anguloAguja(semaforo, nivelPrecio, cobertura);
  // Empieza a la izquierda y barre hasta su posición al montarse.
  const [angulo, setAngulo] = useState(180);
  useEffect(() => {
    const id = requestAnimationFrame(() => setAngulo(objetivo));
    return () => cancelAnimationFrame(id);
  }, [objetivo]);

  const zonaActiva = ZONAS.find((z) => z.color === semaforo);
  const [px, py] = punto(180, 92);

  return (
    <svg
      viewBox="0 0 300 182"
      className="h-auto w-full max-w-[320px]"
      role="img"
      aria-label={zonaActiva ? `Medidor en zona ${zonaActiva.etiqueta.toLowerCase()}: ${titulo || ''}` : 'Medidor sin datos'}
    >
      {ZONAS.map((zona) => (
        <path
          key={zona.color}
          d={arco(zona.desde, zona.hasta)}
          fill="none"
          stroke={zona.trazo}
          strokeWidth="22"
          strokeOpacity={!zonaActiva || zona.color === semaforo ? 1 : 0.25}
        />
      ))}
      {zonaActiva && (
        <g
          style={{
            transform: `rotate(${180 - angulo}deg)`,
            transformOrigin: `${CX}px ${CY}px`,
            transition: 'transform 1.2s cubic-bezier(.2,.8,.2,1)'
          }}
        >
          <line x1={CX} y1={CY} x2={px} y2={py} stroke="#14212B" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      <circle cx={CX} cy={CY} r="9" fill="#14212B" />
      <text x="28" y="178" fontSize="11" fill="#5A6B78">Favorable</text>
      <text x={CX} y="14" fontSize="11" fill="#5A6B78" textAnchor="middle">Con cautela</text>
      <text x="272" y="178" fontSize="11" fill="#5A6B78" textAnchor="end">Alerta</text>
    </svg>
  );
}
