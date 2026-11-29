// ==============================================================================
// Globo de puntos (proyección ortográfica en SVG, sin librerías).
// Dibuja los lugares de las noticias, gira hacia el seleccionado y traza un arco
// animado desde ese lugar hasta Tumaco. Los continentes son polígonos
// aproximados: sirven para ubicarse, no como mapa exacto.
// ==============================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TUMACO } from '../lib/ubicacion';

const D = Math.PI / 180;
const R = 250;
const C = 280;

const POLIGONOS = [
  [[-80,9],[-75,11],[-62,11],[-50,0],[-35,-5],[-39,-15],[-48,-26],[-58,-38],[-65,-55],[-72,-50],[-74,-40],[-71,-18],[-81,-5],[-80,1],[-77,8]],
  [[-168,66],[-140,70],[-95,72],[-80,63],[-60,55],[-66,45],[-76,35],[-81,25],[-97,26],[-97,18],[-88,15],[-83,9],[-78,8],[-86,12],[-92,15],[-105,20],[-112,31],[-124,40],[-125,49],[-135,58],[-150,60],[-165,60]],
  [[-50,60],[-20,70],[-20,82],[-60,82],[-73,77]],
  [[-17,15],[-17,21],[-10,30],[-5,36],[10,37],[20,32],[32,31],[35,28],[43,12],[51,12],[40,-2],[40,-15],[35,-25],[20,-35],[15,-28],[12,-17],[13,-5],[9,4],[-3,5],[-8,4],[-13,8]],
  [[-10,36],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[12,56],[5,60],[10,64],[20,70],[30,71],[40,67],[45,45],[28,41],[22,37],[15,38],[12,44],[3,43]],
  [[26,40],[36,36],[35,30],[45,13],[55,22],[58,25],[66,25],[72,20],[77,8],[80,15],[88,22],[92,22],[98,16],[100,3],[104,1],[106,10],[109,20],[121,30],[122,40],[130,43],[142,47],[143,59],[160,61],[180,66],[180,72],[140,73],[110,77],[70,73],[60,69],[45,68],[40,66],[45,45]],
  [[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-26],[150,-37],[140,-38],[131,-31],[115,-34]],
  [[109,-3],[118,7],[119,0],[116,-4]],
  [[95,5],[106,-6],[104,-6],[95,3]],
  [[130,31],[141,36],[141,42],[135,35]],
  [[-5,50],[1,51],[-2,58],[-6,56]],
  [[44,-25],[47,-25],[50,-15],[49,-12],[44,-17]],
  [[132,-1],[150,-10],[141,-9]]
];

function dentro(x, y, poly) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ok = !ok;
  }
  return ok;
}

function vector(lat, lng) {
  const p = lat * D;
  const l = lng * D;
  return [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)];
}

const TIERRA = (() => {
  const puntos = [];
  for (let lat = -56; lat <= 80; lat += 3) {
    const paso = 3 / Math.max(0.2, Math.cos(lat * D));
    for (let lng = -180; lng < 180; lng += paso) {
      if (POLIGONOS.some((p) => dentro(lng, lat, p))) puntos.push(vector(lat, lng));
    }
  }
  return puntos;
})();

function proyectar(v, lon0, lat0) {
  const cl = Math.cos(lon0 * D), sl = Math.sin(lon0 * D);
  const cp = Math.cos(lat0 * D), sp = Math.sin(lat0 * D);
  const X = v[0] * cl - v[2] * sl;
  const Z1 = v[0] * sl + v[2] * cl;
  const Y = v[1] * cp - Z1 * sp;
  const Z = v[1] * sp + Z1 * cp;
  return { x: C + R * X, y: C - R * Y, z: Z, X, Y };
}

function trazarArco(desde, lon0, lat0) {
  const a = vector(desde.lat, desde.lng);
  const b = vector(TUMACO.lat, TUMACO.lng);
  const ang = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  if (ang < 4 * D) return '';
  const altura = 0.12 + 0.18 * Math.min(1, ang / 1.5);
  let d = '';
  let trazando = false;
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const ka = Math.sin((1 - t) * ang) / Math.sin(ang);
    const kb = Math.sin(t * ang) / Math.sin(ang);
    const h = 1 + altura * Math.sin(Math.PI * t);
    const p = proyectar([(a[0] * ka + b[0] * kb) * h, (a[1] * ka + b[1] * kb) * h, (a[2] * ka + b[2] * kb) * h], lon0, lat0);
    if (p.z > 0 || p.X * p.X + p.Y * p.Y > 1) {
      d += `${trazando ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      trazando = true;
    } else {
      trazando = false;
    }
  }
  return d;
}

function objetivoPara(lugar) {
  return {
    lon: lugar.lng + (TUMACO.lng - lugar.lng) * 0.35,
    lat: Math.max(-25, Math.min(30, (lugar.lat + TUMACO.lat) / 2))
  };
}

/**
 * lugares: [{ clave, nombre, lat, lng, color, pulsa, cantidad, etiqueta }]
 * seleccionado: clave del lugar activo. arcoColor: color del arco hacia Tumaco.
 */
export default function Globo({ lugares, seleccionado, onSeleccionar, arcoColor = '#E0A21A' }) {
  const vista = useRef({ lon: -40, lat: 10, objetivo: null, quieto: 0 });
  const [, setTick] = useState(0);
  const reducido = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const lugarActivo = lugares.find((l) => l.clave === seleccionado) || null;

  useEffect(() => {
    if (!lugarActivo) return;
    const objetivo = objetivoPara(lugarActivo);
    if (reducido) {
      vista.current.lon = objetivo.lon;
      vista.current.lat = objetivo.lat;
      setTick((t) => t + 1);
    } else {
      vista.current.objetivo = objetivo;
    }
  }, [lugarActivo?.clave, lugarActivo?.lat, lugarActivo?.lng, reducido]);

  useEffect(() => {
    if (reducido) return undefined;
    let raf;
    const paso = () => {
      const v = vista.current;
      let cambio = false;
      if (v.objetivo) {
        const dLon = ((v.objetivo.lon - v.lon + 540) % 360) - 180;
        const dLat = v.objetivo.lat - v.lat;
        if (Math.abs(dLon) < 0.05 && Math.abs(dLat) < 0.05) {
          v.lon = v.objetivo.lon; v.lat = v.objetivo.lat; v.objetivo = null; v.quieto = Date.now();
        } else {
          v.lon += dLon * 0.07; v.lat += dLat * 0.07;
        }
        cambio = true;
      } else if (Date.now() - v.quieto > 8000) {
        v.lon += 0.06;
        v.lat += (10 - v.lat) * 0.01;
        cambio = true;
      }
      if (cambio) setTick((t) => (t + 1) % 1e6);
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [reducido]);

  const { lon, lat } = vista.current;
  let lejos = '';
  let cerca = '';
  for (const v of TIERRA) {
    const p = proyectar(v, lon, lat);
    if (p.z <= 0) continue;
    const s = `M${p.x.toFixed(1)} ${p.y.toFixed(1)}h0`;
    if (p.z > 0.32) cerca += s; else lejos += s;
  }
  const arco = lugarActivo ? trazarArco(lugarActivo, lon, lat) : '';
  const casa = proyectar(vector(TUMACO.lat, TUMACO.lng), lon, lat);

  return (
    <div className="relative aspect-square w-full">
      <svg viewBox="0 0 560 560" className="block h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id="globo-esfera" cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E3EBF0" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r="262" fill="none" stroke="#0F766E" strokeOpacity="0.10" strokeWidth="14" />
        <circle cx={C} cy={C} r={R} fill="url(#globo-esfera)" stroke="#D3DDE3" strokeWidth="1.5" />
        <path d={lejos} fill="none" stroke="#CBD6DC" strokeWidth="3.2" strokeLinecap="round" />
        <path d={cerca} fill="none" stroke="#7D93A1" strokeWidth="3.4" strokeLinecap="round" />
        {arco && (
          <>
            <path d={arco} fill="none" stroke={arcoColor} strokeOpacity="0.18" strokeWidth="9" strokeLinecap="round" />
            <path d={arco} fill="none" stroke={arcoColor} strokeWidth="3" strokeLinecap="round" className="globo-arco" />
          </>
        )}
      </svg>

      <div className="absolute inset-0">
        {casa.z > 0.05 && (
          <div
            className="pointer-events-none absolute z-[1] h-5 w-5 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${casa.x / 5.6}%`, top: `${casa.y / 5.6}%` }}
          >
            <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-tinta ring-[3px] ring-white" />
            <span className="absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap rounded bg-white/85 px-1 text-[11px] font-semibold text-tinta">Tumaco</span>
          </div>
        )}
        {lugares.map((lugar) => {
          const p = proyectar(vector(lugar.lat, lugar.lng), lon, lat);
          if (p.z < 0.05) return null;
          const activo = lugar.clave === seleccionado;
          const tam = activo ? 13 : 9 + Math.min(4, Math.log2(lugar.cantidad));
          return (
            <button
              key={lugar.clave}
              type="button"
              onClick={() => onSeleccionar(lugar.clave)}
              aria-label={`${lugar.nombre}: ${lugar.etiqueta}`}
              aria-pressed={activo}
              className="absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-marca-600"
              style={{
                left: `${p.x / 5.6}%`,
                top: `${p.y / 5.6}%`,
                opacity: 0.4 + 0.6 * Math.min(1, p.z * 2),
                zIndex: activo ? 3 : 2
              }}
            >
              {lugar.pulsa && (
                <span
                  className="globo-pulso absolute left-1/2 top-1/2 -ml-1.5 -mt-1.5 h-3 w-3 rounded-full border-2"
                  style={{ borderColor: lugar.color }}
                />
              )}
              <span
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  width: tam,
                  height: tam,
                  background: lugar.color,
                  boxShadow: `0 0 0 2px #fff${activo ? `, 0 0 0 4px ${lugar.color}` : ''}`
                }}
              />
              {lugar.cantidad > 1 && !activo && (
                <span className="absolute -right-0.5 -top-0.5 rounded-full bg-tinta px-1 text-[9px] font-semibold leading-tight text-white">
                  {lugar.cantidad}
                </span>
              )}
              {activo && (
                <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-tinta px-2 py-0.5 text-[11px] font-semibold text-white">
                  {lugar.nombre}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
