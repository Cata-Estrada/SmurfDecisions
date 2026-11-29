import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Play,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { getFuentes, getEjecuciones, getUltimoIdEjecucion } from '../lib/dataService';
import { ejecutarFlujosN8n, esperarEjecucionN8n } from '../lib/n8nService';
import { useAuth } from '../lib/authContext';
import CargaDatosCompra from '../components/CargaDatosCompra';

export default function CentroActualizaciones() {
  const { empresaId, permisos } = useAuth();
  const [fuentes, setFuentes] = useState([]);
  const [ejecuciones, setEjecuciones] = useState([]);
  const [tamanoPagina, setTamanoPagina] = useState(10);
  const [paginaActual, setPaginaActual] = useState(1);
  const [origenDatos, setOrigenDatos] = useState('supabase');
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [ejecutando, setEjecutando] = useState(false);
  const [resultadoEjecucion, setResultadoEjecucion] = useState(null);

  async function cargarDatos() {
    setCargando(true);
    setErrorCarga('');
    try {
      const [resFuentes, resEjecuciones] = await Promise.all([
        getFuentes(empresaId),
        getEjecuciones(empresaId)
      ]);

      setFuentes(resFuentes.data);
      setEjecuciones(resEjecuciones.data);
      setPaginaActual(1);
      setOrigenDatos('supabase');
    } catch (loadError) {
      setErrorCarga(loadError.message);
      setFuentes([]);
      setEjecuciones([]);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, [empresaId]);

  async function iniciarFlujos() {
    setEjecutando(true);
    setResultadoEjecucion(null);
    try {
      const idMinimo = await getUltimoIdEjecucion(empresaId);
      const respuesta = await ejecutarFlujosN8n();
      const flujos = respuesta?.iniciados?.length ? respuesta.iniciados : ['noticias', 'precios'];
      const fallidos = (respuesta?.results || []).filter((r) => !r.ok);
      const esperando = `n8n recibió la orden (${flujos.join(' y ')}). Esperando sus registros en Supabase; las noticias tardan unos minutos…`
        + (fallidos.length ? ` No se pudo iniciar: ${fallidos.map((r) => `${r.flujo} (${r.message})`).join(', ')}.` : '');
      setResultadoEjecucion({ tipo: 'pending', texto: esperando, ejecuciones: [], flujos });

      const resultado = await esperarEjecucionN8n({
        idMinimo,
        empresaId,
        flujos,
        onActualizacion: (ejecuciones) => {
          setResultadoEjecucion({ tipo: 'pending', texto: esperando, ejecuciones, flujos });
        }
      });
      const huboErrores = resultado.ejecuciones.some((ejecucion) => ejecucion?.estado !== 'ok');
      setResultadoEjecucion({
        tipo: resultado.timedOut ? 'warning' : huboErrores ? 'error' : 'success',
        texto: resultado.timedOut
          ? resultado.ejecucionesObservadas?.length
            ? 'Se agotó el tiempo. Supabase recibió registros, pero no de todos los flujos esperados. Revisa las ejecuciones en n8n.'
            : 'Se agotó el tiempo y no aparecieron registros nuevos. Revisa en n8n que los flujos estén activos y terminen sin error.'
          : huboErrores
          ? 'Los flujos terminaron, pero al menos uno registró un error.'
          : 'Los flujos terminaron correctamente. Las noticias nuevas ya están en la bandeja.',
        ejecuciones: resultado.ejecuciones,
        ejecucionesObservadas: resultado.ejecucionesObservadas || [],
        flujos
      });
      await cargarDatos();
    } catch (error) {
      setResultadoEjecucion({
        tipo: 'error',
        texto: error.message,
        ejecuciones: []
      });
    } finally {
      setEjecutando(false);
    }
  }

  const formatearFechaHora = (fechaIso) => {
    if (!fechaIso) return 'Pendiente';
    try {
      const d = new Date(fechaIso);
      return d.toLocaleString('es-CO', {
        dateStyle: 'short',
        timeStyle: 'medium'
      });
    } catch {
      return fechaIso;
    }
  };

  const ejecucionesOrdenadas = [...ejecuciones].sort((a, b) => {
    const fechaA = Date.parse(a.inicio) || 0;
    const fechaB = Date.parse(b.inicio) || 0;
    return fechaB - fechaA;
  });
  const totalPaginas = Math.max(1, Math.ceil(ejecucionesOrdenadas.length / tamanoPagina));
  const paginaVisible = Math.min(paginaActual, totalPaginas);
  const inicioFila = (paginaVisible - 1) * tamanoPagina;
  const ejecucionesVisibles = ejecucionesOrdenadas.slice(inicioFila, inicioFila + tamanoPagina);
  const primeraFila = ejecucionesOrdenadas.length === 0 ? 0 : inicioFila + 1;
  const ultimaFila = Math.min(inicioFila + tamanoPagina, ejecucionesOrdenadas.length);


  const NOMBRE_FLUJO = { noticias: 'Noticias', precios: 'Precio diario' };
  const QUE_HACE = {
    noticias: 'Lee noticias de cacao y Gemini las clasifica por driver, nivel y efecto en el precio.',
    precios: 'Guarda el cierre de Nueva York y la TRM oficial.'
  };
  const FRECUENCIA = { noticias: 'Cada 6 h', precios: 'L–V 6 p. m.' };
  const hace = (fechaIso) => {
    const ms = Date.now() - Date.parse(fechaIso);
    if (!Number.isFinite(ms)) return '—';
    const min = Math.round(ms / 60000);
    if (min < 60) return `hace ${Math.max(1, min)} min`;
    const h = Math.round(min / 60);
    if (h < 48) return `hace ${h} h`;
    return `hace ${Math.round(h / 24)} días`;
  };
  const tarjetasFlujo = ['noticias', 'precios'].map((flujo) => {
    const ultima = ejecucionesOrdenadas.find((e) => e.flujo === flujo);
    return { flujo, ultima };
  });
  const ultimoError = ejecucionesOrdenadas.find((e) => e.estado === 'error');

  // Barras de los últimos 14 días: registros nuevos por día y días con error.
  const dias = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (13 - i));
    return d;
  });
  const barras = dias.map((dia) => {
    const fin = dia.getTime() + 86400000;
    const delDia = ejecuciones.filter((e) => {
      const t = Date.parse(e.inicio);
      return t >= dia.getTime() && t < fin;
    });
    return {
      etiqueta: dia.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }),
      registros: delDia.reduce((s, e) => s + (Number(e.registros_nuevos) || 0), 0),
      error: delDia.some((e) => e.estado === 'error'),
      corridas: delDia.length
    };
  });
  const maxBarra = Math.max(1, ...barras.map((b) => b.registros));

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-tinta">Actualizaciones</h1>
          <p className="mt-1 text-sm text-slate-500">
            {ejecucionesOrdenadas[0]
              ? `Última ejecución ${hace(ejecucionesOrdenadas[0].inicio)} · noticias cada 6 h · precios L–V 6 p. m.`
              : 'Noticias cada 6 h · precios L–V 6 p. m.'}
          </p>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={cargarDatos}
              disabled={cargando || ejecutando}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
              Refrescar
            </button>
            <button
              onClick={iniciarFlujos}
              disabled={ejecutando || !permisos.puedeGestionarReglas}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-marca-600 px-4 text-sm font-semibold text-white hover:bg-marca-700 disabled:opacity-50"
            >
              <Play className={`h-4 w-4 ${ejecutando ? 'animate-pulse' : ''}`} />
              {ejecutando ? 'Esperando resultado…' : 'Ejecutar flujos'}
            </button>
          </div>
          {!permisos.puedeGestionarReglas && <span className="text-xs text-slate-500">Solo el Gerente puede ejecutar los flujos.</span>}
        </div>
      </header>

      {errorCarga && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{errorCarga}</div>
      )}

      {resultadoEjecucion && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-xl px-4 py-3 text-sm ${
            resultadoEjecucion.tipo === 'success' ? 'bg-emerald-50 text-emerald-800'
              : resultadoEjecucion.tipo === 'pending' ? 'bg-sky-50 text-sky-900'
              : resultadoEjecucion.tipo === 'warning' ? 'bg-amber-50 text-amber-900'
              : 'bg-rose-50 text-rose-800'
          }`}
        >
          <p>{resultadoEjecucion.texto}</p>
          {resultadoEjecucion.ejecuciones?.length > 0 && (
            <ul className="mt-2 space-y-1">
              {resultadoEjecucion.ejecuciones.map((ejecucion, indice) => {
                const flujo = resultadoEjecucion.flujos?.[indice];
                return (
                  <li key={ejecucion?.id || `pendiente-${indice}`}>
                    {NOMBRE_FLUJO[flujo] || flujo || `Flujo ${indice + 1}`}:{' '}
                    {ejecucion ? `${ejecucion.estado}${ejecucion.mensaje_error ? ` — ${ejecucion.mensaje_error}` : ''}` : 'esperando registro'}
                  </li>
                );
              })}
            </ul>
          )}
          {resultadoEjecucion.ejecucionesObservadas?.length > 0 && (
            <p className="mt-2">
              Registros nuevos detectados: {resultadoEjecucion.ejecucionesObservadas.map((e) => `${e.flujo} (${e.estado})`).join(', ')}
            </p>
          )}
        </div>
      )}

      {/* Flujos */}
      <section aria-label="Flujos automáticos" className="grid gap-4 md:grid-cols-3">
        {tarjetasFlujo.map(({ flujo, ultima }) => {
          const enCurso = ejecutando && resultadoEjecucion?.flujos?.includes(flujo);
          const ok = ultima?.estado === 'ok';
          return (
            <article key={flujo} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-tinta">{NOMBRE_FLUJO[flujo]}</h2>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  enCurso ? 'bg-sky-50 text-sky-800' : !ultima ? 'bg-slate-100 text-slate-600' : ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                }`}>
                  {enCurso ? 'Ejecutando…' : !ultima ? 'Sin datos' : ok ? 'Al día' : 'Con error'}
                </span>
              </div>
              <p className="flex-1 text-sm text-slate-600">{QUE_HACE[flujo]}</p>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>{FRECUENCIA[flujo]}</span>
                <span>{ultima ? `${hace(ultima.inicio)} · +${ultima.registros_nuevos ?? 0}` : 'Nunca'}</span>
              </div>
            </article>
          );
        })}
        <article className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-tinta">Errores</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ultimoError ? 'bg-amber-50 text-amber-900' : 'bg-emerald-50 text-emerald-800'}`}>
              {ultimoError ? 'Revisar' : 'Sin errores'}
            </span>
          </div>
          <p className="flex-1 text-sm text-slate-600">
            {ultimoError
              ? <>Último error en <strong>{NOMBRE_FLUJO[ultimoError.flujo] || ultimoError.flujo}</strong>: {ultimoError.mensaje_error || 'sin detalle'}</>
              : 'Registra cualquier falla de los otros flujos para revisarla en n8n.'}
          </p>
          <div className="flex justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span>Siempre activo</span>
            <span>{ultimoError ? hace(ultimoError.inicio) : '—'}</span>
          </div>
        </article>
      </section>

      {/* Últimos 14 días */}
      <section aria-label="Registros de los últimos 14 días" className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-tinta">Últimos 14 días</h2>
          <div className="flex gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-marca-600" />Registros nuevos</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />Día con error</span>
          </div>
        </div>
        <div className="mt-4 flex h-40 items-end gap-1.5 border-b border-slate-200 sm:gap-2" role="img"
          aria-label={barras.map((b) => `${b.etiqueta}: ${b.registros}${b.error ? ' con error' : ''}`).join('; ')}>
          {barras.map((b) => (
            <div key={b.etiqueta} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${b.etiqueta}: ${b.registros} registros, ${b.corridas} ejecuciones`}>
              <span className="text-[10px] tabular-nums text-slate-500">{b.registros || ''}</span>
              <div
                className={`w-full max-w-[28px] rounded-t-md ${b.error ? 'bg-rose-500' : 'bg-marca-600'}`}
                style={{ height: b.corridas ? Math.max(4, b.registros / maxBarra * 110) : 0 }}
              />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
          <span>{barras[0].etiqueta}</span>
          <span>Hoy</span>
        </div>
      </section>

      <CargaDatosCompra />

      {/* Fuentes */}
      <section aria-label="Fuentes" className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-tinta">Fuentes</h2>
        <ul className="mt-2 divide-y divide-slate-100">
          {(Array.isArray(fuentes) ? fuentes : []).map((f) => (
            <li key={f.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              <span className="flex-1 font-medium text-tinta">{f.nombre}</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-700">{f.tipo}</span>
              <span className="text-xs text-slate-500">
                {!f.frecuencia_horas ? 'En vivo al abrir la app' : f.frecuencia_horas === 24 ? 'Diaria' : `Cada ${f.frecuencia_horas} h`}
              </span>
            </li>
          ))}
          {(!Array.isArray(fuentes) || fuentes.length === 0) && <li className="py-4 text-sm text-slate-500">Sin fuentes registradas.</li>}
        </ul>
      </section>

      {/* Historial */}
      <section aria-label="Historial de ejecuciones" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="px-5 pt-5">
          <h2 className="font-display text-lg font-semibold text-tinta">Historial de ejecuciones</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="mt-3 w-full min-w-[860px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-2 font-medium">Flujo</th>
                <th className="px-5 py-2 font-medium">Inicio</th>
                <th className="px-5 py-2 font-medium">Fin</th>
                <th className="px-5 py-2 text-right font-medium">Nuevos</th>
                <th className="px-5 py-2 font-medium">Estado</th>
                <th className="px-5 py-2 font-medium">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 border-t border-slate-200">
              {ejecucionesOrdenadas.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-500">No hay ejecuciones registradas.</td></tr>
              ) : (
                ejecucionesVisibles.map((e) => (
                  <tr key={e.id}>
                    <td className="px-5 py-3">
                      <span className="font-medium text-tinta">{NOMBRE_FLUJO[e.flujo] || e.flujo}</span>
                      <span className="block text-xs text-slate-500">{e.fuente}</span>
                    </td>
                    <td className="px-5 py-3 tabular-nums text-slate-600">{formatearFechaHora(e.inicio)}</td>
                    <td className="px-5 py-3 tabular-nums text-slate-600">{formatearFechaHora(e.fin)}</td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums text-tinta">+{e.registros_nuevos ?? 0}</td>
                    <td className="px-5 py-3">
                      {e.estado === 'ok' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800"><CheckCircle2 className="h-3 w-3" />OK</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-800"><AlertCircle className="h-3 w-3" />Error</span>
                      )}
                    </td>
                    <td className="max-w-xs truncate px-5 py-3 text-xs text-slate-500" title={e.mensaje_error || ''}>{e.mensaje_error || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-sm sm:flex-row">
          <div className="flex items-center gap-2 text-slate-600">
            <label htmlFor="tamano-pagina-ejecuciones">Filas:</label>
            <select
              id="tamano-pagina-ejecuciones"
              value={tamanoPagina}
              onChange={(e) => { setTamanoPagina(Number(e.target.value)); setPaginaActual(1); }}
              className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 text-slate-700"
            >
              {[10, 25, 50, 100].map((cantidad) => <option key={cantidad} value={cantidad}>{cantidad}</option>)}
            </select>
            <span className="text-slate-500">{primeraFila}–{ultimaFila} de {ejecucionesOrdenadas.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setPaginaActual((p) => Math.max(1, p - 1))} disabled={paginaVisible === 1}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              <ChevronLeft className="h-4 w-4" /> Anterior
            </button>
            <span className="text-slate-600">{paginaVisible} / {totalPaginas}</span>
            <button type="button" onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
              disabled={paginaVisible === totalPaginas || ejecucionesOrdenadas.length === 0}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Siguiente <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
