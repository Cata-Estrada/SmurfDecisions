// ==============================================================================
// Panel de compra · Coagropacífico
// Ventana de compra (velocímetro), caja frente a capital, alertas automáticas,
// tendencia de la bolsa, alertas abiertas y precio por kilo por calidad.
// Toda la lógica sale de usePanelCompra / compraCacao.js.
// ==============================================================================
import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, RefreshCw } from 'lucide-react';
import { useAuth } from '../lib/authContext';
import { usePanelCompra } from '../lib/useCompraCacao';
import { ETIQUETA_COBERTURA, ETIQUETA_NIVEL } from '../lib/compraCacao';
import { EFECTOS_PRECIO, nombreDriver } from '../lib/catalogos';
import { mostrarMillones, mostrarNumero, mostrarPesos, mostrarPorcentaje } from '../lib/formato';
import Semaforo from '../components/Semaforo';
import LecturaLondres from '../components/LecturaLondres';
import Velocimetro from '../components/Velocimetro';
import Sparkline from '../components/Sparkline';
import InfoTip from '../components/InfoTip';

const TINTE_NIVEL = {
  bajo: 'bg-emerald-50 text-emerald-800',
  medio: 'bg-amber-50 text-amber-900',
  alto: 'bg-rose-50 text-rose-800'
};
const TINTE_COBERTURA = {
  holgada: 'bg-emerald-50 text-emerald-800',
  ajustada: 'bg-amber-50 text-amber-900',
  deficit: 'bg-rose-50 text-rose-800'
};
const COLOR_TITULO = { verde: 'text-emerald-700', amarillo: 'text-amber-700', rojo: 'text-rose-700' };
const COLOR_NIVEL_ALERTA = { alto: 'bg-rose-500', medio: 'bg-amber-400', bajo: 'bg-emerald-500' };

function Tarjeta({ className = '', children, ...props }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`} {...props}>
      {children}
    </section>
  );
}

function Etiqueta({ children }) {
  return <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{children}</p>;
}

function Cifra({ children, className = '' }) {
  return <p className={`font-display text-2xl font-bold tabular-nums text-tinta ${className}`}>{children}</p>;
}

function Aviso({ children }) {
  return (
    <div role="alert" className="flex flex-1 basis-80 items-start gap-2.5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function Esqueleto() {
  return (
    <div className="space-y-5" aria-label="Cargando panel">
      <div className="h-9 w-64 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 lg:col-span-3" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 lg:col-span-2" />
      </div>
    </div>
  );
}

export default function PanelEjecutivo() {
  const { empresaId } = useAuth();
  const {
    cargando,
    error,
    errorMercado,
    configuracion,
    alertas,
    cotizacion,
    precioActual,
    mercado,
    calculo,
    recargar
  } = usePanelCompra(empresaId);

  if (cargando) return <Esqueleto />;

  if (error) {
    return <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>;
  }

  const alertasAbiertas = alertas
    .filter((a) => a.estado !== 'descartada' && a.decision === 'pendiente')
    .sort((a, b) => (b.puntaje || 0) - (a.puntaje || 0));
  const trmOficial = cotizacion?.trm?.value ?? null;
  const trmUsada = Number(configuracion.trm_cop) || null;
  const trmDesfase = trmOficial && trmUsada ? (trmUsada - trmOficial) / trmOficial * 100 : null;
  const recomendacion = calculo.recomendacion;
  const calidadesPerdida = calculo.calidades.filter((c) => c.debajoCostoProduccion);
  const coberturaTanque = calculo.coberturaPct !== null ? Math.max(4, Math.min(100, calculo.coberturaPct)) : 0;
  const banda = mercado.percentil25 !== null ? { desde: mercado.percentil25, hasta: mercado.percentil75 } : null;
  const ventanaPuntos = mercado.observaciones.filter((p) =>
    p.timestamp >= (mercado.observaciones.at(-1)?.timestamp ?? 0) - mercado.ventanaDias * 86400000
  );

  const frases = [
    mercado.variacionPct !== null
      ? [`La bolsa ${mercado.variacionPct >= 0 ? 'subió' : 'bajó'} ${mostrarPorcentaje(Math.abs(mercado.variacionPct))}`, ` en ${mercado.diasVariacion} días hábiles.`]
      : ['Sin variación de bolsa', ' disponible todavía.'],
    calculo.listo
      ? [`Tu caja cubre el ${mostrarPorcentaje(calculo.coberturaPct)}`, `: ${ETIQUETA_COBERTURA[calculo.cobertura]?.toLowerCase()}.`]
      : ['Faltan parámetros', ' para calcular la cobertura.'],
    recomendacion
      ? [recomendacion.titulo, '.']
      : ['Sin recomendación', ' hasta tener precio y parámetros.']
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-tinta">Panel de compra</h1>
          <p className="mt-1 text-sm text-slate-500">Reglas claras, no pronósticos.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={recargar}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            Actualizar
          </button>
          <Link
            to="/dashboard/simulador"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-marca-600 px-3.5 text-sm font-semibold text-white hover:bg-marca-700"
          >
            Abrir simulador
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {errorMercado && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{errorMercado}</div>
      )}

      {/* Hoy en tres frases */}
      <Tarjeta className="grid gap-3 sm:grid-cols-3" aria-label="Resumen del día">
        <div className="sm:col-span-3"><Etiqueta>Hoy en tres frases</Etiqueta></div>
        {frases.map(([fuerte, resto]) => (
          <p key={fuerte} className="text-sm text-slate-600"><strong className="text-tinta">{fuerte}</strong>{resto}</p>
        ))}
      </Tarjeta>

      {(mercado.alertaVariacion || calidadesPerdida.length > 0) && (
        <div className="flex flex-wrap gap-3">
          {mercado.alertaVariacion && (
            <Aviso>
              <strong>Movimiento de bolsa:</strong> {mostrarPorcentaje(mercado.variacionPct, { signo: true })} en {mercado.diasVariacion} días hábiles (umbral {mostrarNumero(mercado.umbralVariacion)} %).
            </Aviso>
          )}
          {calidadesPerdida.length > 0 && (
            <Aviso>
              <strong>Precio de equilibrio:</strong>{' '}
              {calidadesPerdida.map((c) => `${c.nombre} se paga a ${mostrarPesos(c.precioCompraCopKg)}/kg y cuesta ${mostrarPesos(c.costo_produccion_cop_kg)}/kg`).join('; ')}.
              {' '}El productor estaría trabajando a pérdida.
            </Aviso>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Ventana de compra */}
        <Tarjeta className="flex flex-wrap items-center gap-6 lg:col-span-3" aria-label="Ventana de compra recomendada">
          <div className="flex-1 basis-60">
            <Velocimetro
              semaforo={recomendacion?.semaforo}
              nivelPrecio={calculo.nivelPrecio}
              cobertura={calculo.cobertura}
              titulo={recomendacion?.titulo}
            />
          </div>
          <div className="flex flex-1 basis-64 flex-col gap-2">
            <Etiqueta>Ventana de compra recomendada</Etiqueta>
            {recomendacion ? (
              <>
                <p className={`font-display text-3xl font-bold leading-tight ${COLOR_TITULO[recomendacion.semaforo] || 'text-tinta'}`}>
                  {recomendacion.titulo}
                </p>
                <p className="text-sm text-slate-600">{recomendacion.recomendacion}</p>
                <div className="mt-1 flex flex-wrap gap-2 text-xs font-semibold">
                  {calculo.nivelPrecio && (
                    <span className={`rounded-full px-2.5 py-1 ${TINTE_NIVEL[calculo.nivelPrecio]}`}>
                      Precio {ETIQUETA_NIVEL[calculo.nivelPrecio].toLowerCase()} · {mercado.ventanaDias} días
                    </span>
                  )}
                  {calculo.cobertura && (
                    <span className={`rounded-full px-2.5 py-1 ${TINTE_COBERTURA[calculo.cobertura]}`}>
                      Caja {ETIQUETA_COBERTURA[calculo.cobertura].toLowerCase()} · {mostrarPorcentaje(calculo.coberturaPct)}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-600">
                {calculo.listo
                  ? `Faltan cierres de bolsa en la ventana de ${mercado.ventanaDias} días para ubicar el precio.`
                  : <>Faltan parámetros o calidades. <Link to="/dashboard/simulador" className="font-semibold text-marca-700 underline">Complétalos en el simulador</Link>.</>}
              </p>
            )}
          </div>
        </Tarjeta>

        {/* Caja frente a capital */}
        <Tarjeta className="flex gap-5 lg:col-span-2" aria-label="Caja frente a capital requerido">
          <div className="relative h-56 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-slate-200 bg-fondo" aria-hidden="true">
            <div
              className="absolute inset-x-0 bottom-0 bg-marca-600 transition-[height] duration-1000 ease-out"
              style={{ height: `${coberturaTanque}%` }}
            />
            <div className="absolute inset-x-0 top-0 border-t-2 border-dashed border-tinta" />
          </div>
          <div className="flex flex-col justify-between gap-2">
            <div>
              <Etiqueta>Capital requerido</Etiqueta>
              <Cifra>{mostrarMillones(calculo.capitalRequerido)}</Cifra>
            </div>
            <div>
              <Etiqueta>Caja disponible</Etiqueta>
              <Cifra className="text-marca-700">{mostrarMillones(configuracion.caja_disponible_cop)}</Cifra>
            </div>
            <div>
              <Etiqueta>{calculo.brechaCop > 0 ? 'Falta de caja' : 'Caja de sobra'}</Etiqueta>
              <Cifra className={calculo.brechaCop > 0 ? 'text-rose-700' : 'text-emerald-700'}>
                {calculo.listo ? mostrarMillones(Math.abs(calculo.brechaCop)) : '—'}
              </Cifra>
            </div>
            {calculo.bolsaMaximaUsdT > 0 && (
              <p className="text-xs text-slate-600">
                La caja soporta una bolsa de hasta <strong>US$ {mostrarNumero(calculo.bolsaMaximaUsdT, { maximumFractionDigits: 0 })}/t</strong>
              </p>
            )}
          </div>
        </Tarjeta>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Tarjeta>
          <Etiqueta>Bolsa Nueva York · {mercado.ventanaDias} días</Etiqueta>
          <Cifra className="mt-1">
            {precioActual ? `US$ ${mostrarNumero(precioActual, { maximumFractionDigits: 0 })}` : '—'}
            {mercado.variacionPct !== null && (
              <span className={`ml-2 text-sm font-semibold ${mercado.variacionPct > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                {mercado.variacionPct > 0 ? '▲' : '▼'} {mostrarPorcentaje(Math.abs(mercado.variacionPct))} en {mercado.diasVariacion} días
              </span>
            )}
          </Cifra>
          <div className="mt-3"><Sparkline puntos={ventanaPuntos} banda={banda} color="#D94A2B" /></div>
          {banda && (
            <p className="mt-2 text-xs text-slate-500">
              Franja: P25 US$ {mostrarNumero(banda.desde, { maximumFractionDigits: 0 })} – P75 US$ {mostrarNumero(banda.hasta, { maximumFractionDigits: 0 })}
            </p>
          )}
          <div className="mt-1"><LecturaLondres londres={cotizacion?.londres} compacta /></div>
        </Tarjeta>

        <Tarjeta>
          <Etiqueta>TRM del cálculo</Etiqueta>
          <Cifra className="mt-1">{mostrarPesos(trmUsada, 2)}</Cifra>
          <p className="mt-2 text-sm text-slate-600">
            {trmOficial
              ? <>Oficial hoy: {mostrarPesos(trmOficial, 2)}{trmDesfase !== null && Math.abs(trmDesfase) >= 0.5 && (
                  <span className="font-semibold text-amber-700"> ({mostrarPorcentaje(trmDesfase, { signo: true })} de desfase)</span>
                )}</>
              : 'TRM oficial no disponible'}
          </p>
        </Tarjeta>

        <Tarjeta>
          <div className="flex items-center justify-between">
            <Etiqueta>Alertas abiertas</Etiqueta>
            <Link to="/dashboard/noticias" className="inline-flex items-center gap-1 text-xs font-semibold text-marca-700 hover:text-marca-800">
              Ver noticias <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <Cifra className="mt-1">
            {alertasAbiertas.length} <span className="text-sm font-medium text-slate-500">pendientes de decisión</span>
          </Cifra>
          <ul className="mt-3 space-y-2">
            {alertasAbiertas.slice(0, 3).map((alerta) => {
              const efecto = EFECTOS_PRECIO[alerta.efecto_precio];
              return (
                <li key={alerta.id} className="flex items-start gap-2 text-xs text-slate-700">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${COLOR_NIVEL_ALERTA[(alerta.nivel || '').toLowerCase()] || 'bg-slate-300'}`} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="line-clamp-1 font-medium text-tinta">{alerta.titulo}</span>
                    <span className="text-slate-500">{nombreDriver(alerta.factor)}{efecto ? ` · ${efecto.etiqueta}` : ''}</span>
                  </span>
                </li>
              );
            })}
            {alertasAbiertas.length === 0 && <li className="text-xs text-slate-500">No hay alertas abiertas.</li>}
          </ul>
        </Tarjeta>
      </div>

      {/* Calidades */}
      <Tarjeta className="p-0" aria-label="Precio por kilo y semáforo por calidad">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pb-2 pt-5">
          <h2 className="font-display text-lg font-semibold text-tinta">Precio por kilo por calidad</h2>
          {calculo.listo && (
            <p className="text-xs text-slate-600">
              {calculo.fraccionCaja >= 1
                ? `La caja cubre los ${mostrarNumero(calculo.volumenTotalKg, { maximumFractionDigits: 0 })} kg planeados.`
                : `La caja alcanza para ${mostrarNumero(calculo.kgAlcanzablesTotal, { maximumFractionDigits: 0 })} de ${mostrarNumero(calculo.volumenTotalKg, { maximumFractionDigits: 0 })} kg (${mostrarPorcentaje(calculo.fraccionCaja * 100)}).`}
            </p>
          )}
        </div>
        {calculo.calidades.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            No hay calidades registradas. <Link to="/dashboard/simulador" className="font-semibold text-marca-700 underline">Agrégalas en el simulador</Link>.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Calidad</th>
                  <th className="px-5 py-3 text-right font-medium">Precio de compra</th>
                  <th className="px-5 py-3 text-right font-medium">
                    Rango esperado <InfoTip texto={`El precio por kilo si la bolsa estuviera en su P25 y su P75 de ${mercado.ventanaDias} días.`} />
                  </th>
                  <th className="px-5 py-3 text-right font-medium">
                    Margen <InfoTip texto="Valor de referencia (bolsa + diferencial, en pesos) menos el precio de compra con acopio." />
                  </th>
                  <th className="px-5 py-3 font-medium">
                    Alcanza la caja <InfoTip texto="Kilos del volumen planeado que se pueden pagar hoy con la caja disponible." />
                  </th>
                  <th className="px-5 py-3 text-right font-medium">Capital</th>
                  <th className="px-5 py-3 font-medium">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 border-t border-slate-200 tabular-nums">
                {calculo.calidades.map((calidad) => {
                  const fraccion = calidad.kgAlcanzables != null && Number(calidad.volumen_kg) > 0
                    ? Math.min(1, calidad.kgAlcanzables / Number(calidad.volumen_kg)) : null;
                  return (
                    <tr key={calidad.id || calidad.nombre}>
                      <td className="px-5 py-3.5 font-semibold text-tinta">
                        {calidad.nombre}
                        {calidad.esMayorMargen && (
                          <span className="ml-2 rounded-full bg-marca-50 px-2 py-0.5 text-[11px] font-semibold text-marca-700">Mayor margen</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-tinta">
                        {calidad.lista ? `${mostrarPesos(calidad.precioCompraCopKg)}/kg` : 'Incompleta'}
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-600">
                        {calidad.percentil25CopKg != null
                          ? `${mostrarPesos(calidad.percentil25CopKg)} – ${mostrarPesos(calidad.percentil75CopKg)}`
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-600">
                        {calidad.margenCooperativaCopKg != null ? `${mostrarPesos(calidad.margenCooperativaCopKg)}/kg` : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {fraccion !== null ? (
                          <div className="flex items-center gap-3">
                            <div className="h-1.5 w-24 rounded-full bg-slate-200" aria-hidden="true">
                              <div className="h-1.5 rounded-full bg-marca-600" style={{ width: `${fraccion * 100}%` }} />
                            </div>
                            <span className="whitespace-nowrap">
                              {mostrarNumero(calidad.kgAlcanzables, { maximumFractionDigits: 0 })} de {mostrarNumero(calidad.volumen_kg, { maximumFractionDigits: 0 })} kg
                            </span>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-600">{mostrarMillones(calidad.capitalConAcopio)}</td>
                      <td className="px-5 py-3.5">
                        {calidad.recomendacion ? (
                          <Semaforo color={calidad.semaforo} etiqueta={calidad.debajoCostoProduccion ? 'Precio de equilibrio' : calidad.recomendacion.titulo} />
                        ) : calidad.debajoCostoProduccion ? (
                          <Semaforo color="rojo" etiqueta="Bajo el costo de producción" />
                        ) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>

      <p className="text-xs text-slate-500">
        Bolsa: futuro ICE (CC=F) vía Yahoo Finance, puede tener retraso. Londres: ICCO. TRM: Superintendencia Financiera.
      </p>
    </div>
  );
}
