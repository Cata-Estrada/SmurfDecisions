// ==============================================================================
// Matriz de drivers del cacao · Coagropacífico
// Seis drivers que reemplazan a los factores PESTEL como núcleo del análisis
// (la equivalencia PESTEL se conserva). Radar de intensidad, matriz de
// probabilidad × impacto y detalle por driver. Solo cuentan alertas validadas.
// ==============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Minus, TrendingDown, TrendingUp, X } from 'lucide-react';
import { getAlertas } from '../lib/dataService';
import { useAuth } from '../lib/authContext';
import { DRIVERS, EFECTOS_PRECIO, nombreTipoEvento } from '../lib/catalogos';
import { formatearFechaPublicacion } from '../lib/fechas';
import NivelBadge from '../components/NivelBadge';
import InfoTip from '../components/InfoTip';

function nivelPorPuntaje(puntaje) {
  if (puntaje >= 15) return 'Alto';
  if (puntaje >= 8) return 'Medio';
  return 'Bajo';
}

const TINTE_NIVEL = { Alto: '#D94A2B', Medio: '#E0A21A', Bajo: '#1F9D74' };

function Presion({ sube, baja }) {
  const base = 'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold';
  if (sube === 0 && baja === 0) return <span className={`${base} bg-slate-100 text-slate-600`}><Minus className="h-3 w-3" />Sin presión</span>;
  if (sube > baja) return <span className={`${base} bg-rose-50 text-rose-700`}><TrendingUp className="h-3 w-3" />Al alza</span>;
  if (baja > sube) return <span className={`${base} bg-emerald-50 text-emerald-700`}><TrendingDown className="h-3 w-3" />A la baja</span>;
  return <span className={`${base} bg-slate-100 text-slate-700`}><Minus className="h-3 w-3" />Mixta</span>;
}

// Radar hexagonal: un eje por driver, valor = puntaje máximo / 25.
function Radar({ metricas, activo, onElegir }) {
  const cx = 160;
  const cy = 150;
  const r = 110;
  const ang = (i) => (-90 + i * (360 / metricas.length)) * Math.PI / 180;
  const punto = (i, f) => [cx + r * f * Math.cos(ang(i)), cy + r * f * Math.sin(ang(i))];
  const anillo = (f) => metricas.map((_, i) => punto(i, f).map((n) => n.toFixed(1)).join(',')).join(' ');
  const hayDatos = metricas.some((m) => m.total > 0);
  const datos = metricas.map((m, i) => punto(i, Math.max(0.04, m.maxPuntaje / 25)).map((n) => n.toFixed(1)).join(',')).join(' ');

  return (
    <svg viewBox="-120 0 560 300" className="mx-auto block h-auto w-full max-w-[520px]" role="img"
      aria-label={`Radar de drivers: ${metricas.map((m) => `${m.nombre} ${m.maxPuntaje}`).join(', ')}`}>
      {[1, 0.6, 0.2].map((f) => (
        <polygon key={f} points={anillo(f)} fill={f === 1 ? '#F4F6F8' : 'none'} stroke={f === 1 ? '#D3DDE3' : '#E2E7EC'} />
      ))}
      {metricas.map((_, i) => {
        const [x, y] = punto(i, 1);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#E2E7EC" />;
      })}
      {hayDatos && <polygon points={datos} fill="#0F766E" fillOpacity="0.16" stroke="#0F766E" strokeWidth="2" strokeLinejoin="round" />}
      {metricas.map((m, i) => {
        const [x, y] = punto(i, Math.max(0.04, m.maxPuntaje / 25));
        const [lx, ly] = punto(i, 1.16);
        const anchor = Math.abs(lx - cx) < 5 ? 'middle' : lx > cx ? 'start' : 'end';
        const esActivo = m.codigo === activo;
        return (
          <g key={m.codigo} onClick={() => onElegir(m.codigo)} className="cursor-pointer">
            {hayDatos && <circle cx={x} cy={y} r={esActivo ? 6 : 4} fill={esActivo ? '#0F766E' : '#fff'} stroke="#0F766E" strokeWidth="2" />}
            <text x={lx} y={ly + 4} textAnchor={anchor} fontSize="13" fill="#14212B" fontWeight={esActivo ? 700 : 400}>
              {m.nombre}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function MatrizDrivers() {
  const { empresaId } = useAuth();
  const [alertas, setAlertas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [activo, setActivo] = useState(DRIVERS[0].codigo);
  const [celda, setCelda] = useState(null); // { p, i } para filtrar la lista

  useEffect(() => {
    setCargando(true);
    getAlertas(empresaId)
      .then(({ data }) => setAlertas(data))
      .catch((errorCarga) => setError(errorCarga.message))
      .finally(() => setCargando(false));
  }, [empresaId]);

  const validadas = useMemo(() => alertas.filter((a) => a.estado === 'validada'), [alertas]);

  const metricas = useMemo(() => DRIVERS.map((driver) => {
    const delDriver = validadas.filter((a) => a.factor === driver.codigo);
    const maxPuntaje = delDriver.reduce((max, a) => Math.max(max, Number(a.puntaje) || 0), 0);
    return {
      ...driver,
      alertas: [...delDriver].sort((a, b) =>
        new Date(b.fecha_publicacion || 0).getTime() - new Date(a.fecha_publicacion || 0).getTime()),
      total: delDriver.length,
      maxPuntaje,
      nivel: nivelPorPuntaje(maxPuntaje),
      sube: delDriver.filter((a) => a.efecto_precio === 'sube').length,
      baja: delDriver.filter((a) => a.efecto_precio === 'baja').length
    };
  }), [validadas]);

  if (cargando) {
    return (
      <div className="space-y-5" aria-label="Cargando drivers">
        <div className="h-9 w-48 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }
  if (error) return <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>;

  const seleccionado = metricas.find((m) => m.codigo === activo) || metricas[0];
  const enMatriz = validadas.filter((a) => a.factor === seleccionado.codigo && a.probabilidad && a.impacto);
  const lista = celda
    ? seleccionado.alertas.filter((a) => a.probabilidad === celda.p && a.impacto === celda.i)
    : seleccionado.alertas;

  function elegirDriver(codigo) {
    setActivo(codigo);
    setCelda(null);
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight text-tinta">Drivers</h1>
        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
          Qué está empujando el precio del cacao
          <InfoTip texto="Seis drivers reemplazan a PESTEL como núcleo del análisis (la equivalencia se conserva). Solo cuentan las noticias validadas: el nivel es su puntaje más alto y la presión compara cuántas suben o bajan el precio." />
        </p>
      </header>

      {validadas.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <span>
            Aún no hay noticias validadas{alertas.length > 0 ? ` (${alertas.length} esperan revisión)` : ''}. El radar y la matriz se llenan cuando el analista las valida.
          </span>
          <Link to="/dashboard/noticias" className="inline-flex items-center gap-1 font-semibold text-amber-900 underline">
            Ir a Noticias <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-label="Intensidad por driver" className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-1 font-display text-lg font-semibold text-tinta">
            Intensidad por driver
            <InfoTip texto="Cada eje llega hasta el puntaje más alto (de 25) entre las noticias validadas de ese driver. Toca un driver para ver su detalle." />
          </h2>
          <Radar metricas={metricas} activo={seleccionado.codigo} onElegir={elegirDriver} />
        </section>

        <section aria-label="Probabilidad por impacto" className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-tinta">Probabilidad × impacto</h2>
            <span className="text-xs text-slate-500">{seleccionado.nombre} · {enMatriz.length} validadas</span>
          </div>
          <div className="mt-4 flex gap-2">
            <span className="flex items-center text-[11px] text-slate-500 [writing-mode:vertical-rl] rotate-180">Impacto →</span>
            <div className="grid flex-1 grid-cols-5 gap-1">
              {[5, 4, 3, 2, 1].flatMap((imp) => [1, 2, 3, 4, 5].map((prob) => {
                const s = prob * imp;
                const n = enMatriz.filter((a) => a.probabilidad === prob && a.impacto === imp).length;
                const elegida = celda?.p === prob && celda?.i === imp;
                const fondo = s >= 15 ? 'bg-rose-50' : s >= 8 ? 'bg-amber-50' : 'bg-emerald-50';
                const burbuja = s >= 15 ? 'bg-rose-600' : s >= 8 ? 'bg-amber-600' : 'bg-emerald-600';
                return (
                  <button
                    key={`${prob}-${imp}`}
                    type="button"
                    disabled={n === 0}
                    onClick={() => setCelda(elegida ? null : { p: prob, i: imp })}
                    aria-label={`Probabilidad ${prob}, impacto ${imp}: ${n} noticias`}
                    aria-pressed={elegida}
                    className={`flex aspect-square items-center justify-center rounded-lg ${fondo} ${elegida ? 'ring-2 ring-tinta' : ''} disabled:cursor-default`}
                  >
                    {n > 0 && (
                      <span
                        className={`flex items-center justify-center rounded-full text-xs font-semibold text-white ${burbuja}`}
                        style={{ width: 22 + Math.min(n, 5) * 5, height: 22 + Math.min(n, 5) * 5 }}
                      >
                        {n}
                      </span>
                    )}
                  </button>
                );
              }))}
            </div>
          </div>
          <p className="mt-2 pl-6 text-center text-[11px] text-slate-500">Probabilidad →</p>
        </section>
      </div>

      <section aria-label="Drivers" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {metricas.map((m) => {
          const esActivo = m.codigo === seleccionado.codigo;
          return (
            <button
              key={m.codigo}
              type="button"
              onClick={() => elegirDriver(m.codigo)}
              aria-pressed={esActivo}
              className={`flex flex-col gap-2.5 rounded-2xl border bg-white p-4 text-left transition-colors ${
                esActivo ? 'border-marca-600 ring-1 ring-marca-600' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-semibold text-tinta">{m.nombre}</span>
                <Presion sube={m.sube} baja={m.baja} />
              </span>
              <span className="text-sm leading-snug text-slate-600">{m.queVigila}</span>
              <span className="flex items-center gap-2 text-xs text-slate-500">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{m.pestel}</span>
                <span>{m.total} {m.total === 1 ? 'validada' : 'validadas'}</span>
                {m.total > 0 && (
                  <span className="ml-auto h-2.5 w-2.5 rounded-full" style={{ background: TINTE_NIVEL[m.nivel] }} aria-label={`Nivel ${m.nivel}`} />
                )}
              </span>
            </button>
          );
        })}
      </section>

      <section aria-label={`Noticias de ${seleccionado.nombre}`} className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-tinta">{seleccionado.nombre}</h2>
            <p className="text-xs text-slate-500">
              {seleccionado.total} validadas · {seleccionado.sube} al alza · {seleccionado.baja} a la baja
            </p>
          </div>
          {celda && (
            <button type="button" onClick={() => setCelda(null)}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">
              Probabilidad {celda.p} × impacto {celda.i} <X className="h-3 w-3" />
            </button>
          )}
        </div>
        {lista.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No hay noticias validadas de este driver.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {lista.map((alerta) => {
              const efecto = EFECTOS_PRECIO[alerta.efecto_precio];
              return (
                <li key={alerta.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-snug text-tinta">{alerta.titulo}</p>
                    {alerta.resumen && <p className="mt-1 text-sm text-slate-600">{alerta.resumen}</p>}
                    <p className="mt-1 text-xs text-slate-500">
                      {nombreTipoEvento(alerta.tipo_evento)} · {alerta.fuente} · {formatearFechaPublicacion(alerta.fecha_publicacion)}
                      {alerta.enlace && (
                        <a href={alerta.enlace} target="_blank" rel="noopener noreferrer" className="ml-2 inline-flex items-center gap-0.5 font-medium text-marca-700 hover:underline">
                          Fuente <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {efecto && <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${efecto.clase}`}>{efecto.etiqueta}</span>}
                    {alerta.puntaje && <NivelBadge nivel={alerta.nivel} puntaje={alerta.puntaje} size="sm" />}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
