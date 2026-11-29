import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Plus,
  RefreshCw,
  Save,
  Trash2
} from 'lucide-react';
import PrecioCacaoChart from '../components/PrecioCacaoChart';
import EscenariosCapital from '../components/EscenariosCapital';
import Semaforo from '../components/Semaforo';
import LecturaLondres from '../components/LecturaLondres';
import CurvaCapital from '../components/CurvaCapital';
import InfoTip from '../components/InfoTip';
import { AYUDA_CAMPOS, textoAyuda } from '../lib/ayudaCampos';
import { useAuth } from '../lib/authContext';
import {
  eliminarCalidadCacao,
  getDatosCompraCacao,
  guardarCalidadCacao,
  guardarConfiguracionCompraCacao
} from '../lib/dataService';
import {
  ETIQUETA_COBERTURA,
  ETIQUETA_NIVEL,
  UMBRALES_PREDETERMINADOS,
  calcularCompraCacao,
  resumirMercado,
  valorNumerico
} from '../lib/compraCacao';
import { mostrarMillones, mostrarNumero, mostrarPesos, mostrarPorcentaje } from '../lib/formato';

const CONFIGURACION_VACIA = {
  trm_cop: '',
  margen_pct: '',
  caja_disponible_cop: '',
  colchon_pct: '',
  ...Object.fromEntries(Object.keys(UMBRALES_PREDETERMINADOS).map((campo) => [campo, '']))
};

const CAMPOS_UMBRAL = [
  ['ventana_percentil_dias', 'Ventana de percentiles (días)', '1'],
  ['dias_variacion', 'Días hábiles para la variación', '1'],
  ['umbral_variacion_pct', 'Alerta de variación (%)', '0.1'],
  ['cobertura_ajustada_pct', 'Cobertura mínima (%)', '1'],
  ['cobertura_holgada_pct', 'Cobertura holgada desde (%)', '1']
];

function desdeBaseDeDatos(configuracion) {
  return Object.fromEntries(
    Object.keys(CONFIGURACION_VACIA).map((field) => [
      field,
      configuracion?.[field] ?? ''
    ])
  );
}

function nuevaCalidad() {
  return {
    id: null,
    nombre: '',
    diferencial_usd_t: '',
    volumen_kg: '',
    acopio_pct: '',
    costo_produccion_cop_kg: ''
  };
}

function aValorGuardable(value) {
  return value === '' || value === null || value === undefined ? null : Number(value);
}

function validarConfiguracion(configuracion) {
  const trm = valorNumerico(configuracion.trm_cop);
  const margen = valorNumerico(configuracion.margen_pct);
  const caja = valorNumerico(configuracion.caja_disponible_cop);
  const colchon = valorNumerico(configuracion.colchon_pct);

  if (trm !== null && trm <= 0) return 'La TRM debe ser mayor que cero.';
  if (margen !== null && (margen < 0 || margen >= 100)) {
    return 'El margen debe ser igual o mayor que 0 y menor que 100 %.';
  }
  if (caja !== null && caja < 0) return 'La caja disponible no puede ser negativa.';
  if (colchon !== null && colchon < 0) return 'El colchón no puede ser negativo.';

  for (const [campo, etiqueta] of CAMPOS_UMBRAL) {
    const valor = valorNumerico(configuracion[campo]);
    if (valor === null || valor <= 0) return `${etiqueta}: escribe un valor mayor que cero.`;
  }
  if (Number(configuracion.cobertura_holgada_pct) <= Number(configuracion.cobertura_ajustada_pct)) {
    return 'La cobertura holgada debe ser mayor que la cobertura mínima.';
  }
  return '';
}

export default function CompraCacao() {
  const { empresaId, permisos, user } = useAuth();
  const puedeEditar = permisos.puedeEditarRiesgos;
  const [configuracion, setConfiguracion] = useState(CONFIGURACION_VACIA);
  const [calidades, setCalidades] = useState([]);
  const [reglasCompra, setReglasCompra] = useState([]);
  const [cotizacionMercado, setCotizacionMercado] = useState(null);
  const [trmOficial, setTrmOficial] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function cargarDatos() {
    setCargando(true);
    setError('');
    try {
      const datos = await getDatosCompraCacao(empresaId);
      setConfiguracion(desdeBaseDeDatos({ ...UMBRALES_PREDETERMINADOS, ...(datos.configuracion || {}) }));
      setReglasCompra(datos.reglasCompra);
      setCalidades(datos.calidades.map((calidad) => ({
        ...calidad,
        diferencial_usd_t: calidad.diferencial_usd_t ?? '',
        volumen_kg: calidad.volumen_kg ?? '',
        acopio_pct: calidad.acopio_pct ?? '',
        costo_produccion_cop_kg: calidad.costo_produccion_cop_kg ?? ''
      })));
    } catch (loadError) {
      setError(loadError.message || 'No se pudieron cargar los datos de compra de cacao.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, [empresaId]);

  const mercado = useMemo(
    () => resumirMercado(cotizacionMercado?.points || [], configuracion),
    [cotizacionMercado, configuracion]
  );
  const recibirCotizacion = useCallback((cotizacion) => {
    setCotizacionMercado(cotizacion);
    if (cotizacion?.trm) setTrmOficial(cotizacion.trm);
    else if (!cotizacion) setTrmOficial(null);
  }, []);
  const precioActual = cotizacionMercado?.quote?.price ?? null;
  const cambioDiarioPct = cotizacionMercado?.quote?.changePercent ?? null;
  const calculo = useMemo(
    () => calcularCompraCacao(configuracion, calidades, precioActual, mercado, { reglas: reglasCompra }),
    [configuracion, calidades, precioActual, mercado, reglasCompra]
  );

  async function guardarParametros() {
    const errorConfiguracion = validarConfiguracion(configuracion);
    if (errorConfiguracion) {
      setError(errorConfiguracion);
      setMensaje('');
      return;
    }

    const calidadesParaGuardar = calidades.filter((calidad) =>
      calidad.nombre.trim() ||
      calidad.diferencial_usd_t !== '' ||
      calidad.volumen_kg !== '' ||
      calidad.acopio_pct !== '' ||
      calidad.costo_produccion_cop_kg !== ''
    );
    const calidadIncompleta = calidadesParaGuardar.find((calidad) =>
      !calidad.nombre.trim() ||
      (calidad.diferencial_usd_t !== '' && valorNumerico(calidad.diferencial_usd_t) === null) ||
      (calidad.volumen_kg !== '' &&
        (valorNumerico(calidad.volumen_kg) === null || Number(calidad.volumen_kg) <= 0)) ||
      (calidad.acopio_pct !== '' &&
        (valorNumerico(calidad.acopio_pct) === null || Number(calidad.acopio_pct) < 0)) ||
      (calidad.costo_produccion_cop_kg !== '' &&
        (valorNumerico(calidad.costo_produccion_cop_kg) === null ||
          Number(calidad.costo_produccion_cop_kg) < 0))
    );
    if (calidadIncompleta) {
      setError('Completa el nombre y corrige los valores ingresados en cada calidad antes de guardar.');
      setMensaje('');
      return;
    }

    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      await guardarConfiguracionCompraCacao(
        empresaId,
        user.id,
        Object.fromEntries(
          Object.entries(configuracion).map(([field, value]) => [field, aValorGuardable(value)])
        )
      );
      const calidadesGuardadas = await Promise.all(
        calidadesParaGuardar.map((calidad) => guardarCalidadCacao(empresaId, user.id, {
          ...(calidad.id ? { id: calidad.id } : {}),
          nombre: calidad.nombre.trim(),
          diferencial_usd_t: aValorGuardable(calidad.diferencial_usd_t),
          volumen_kg: aValorGuardable(calidad.volumen_kg),
          acopio_pct: aValorGuardable(calidad.acopio_pct),
          costo_produccion_cop_kg: aValorGuardable(calidad.costo_produccion_cop_kg)
        }))
      );
      setCalidades(calidadesGuardadas.map((calidad) => ({
        ...calidad,
        diferencial_usd_t: calidad.diferencial_usd_t ?? '',
        volumen_kg: calidad.volumen_kg ?? '',
        acopio_pct: calidad.acopio_pct ?? '',
        costo_produccion_cop_kg: calidad.costo_produccion_cop_kg ?? ''
      })));
      setMensaje('Parámetros guardados en Supabase.');
    } catch (saveError) {
      setError(saveError.message || 'No se pudieron guardar los parámetros.');
    } finally {
      setGuardando(false);
    }
  }

  async function borrarCalidad(calidad) {
    if (calidad.id && !window.confirm(`¿Eliminar la calidad "${calidad.nombre}"?`)) return;
    setError('');
    setMensaje('');
    try {
      if (calidad.id) await eliminarCalidadCacao(calidad.id, empresaId);
      setCalidades((prev) => prev.filter((item) => item !== calidad));
      setMensaje(calidad.id ? 'Calidad eliminada.' : 'Borrador eliminado.');
    } catch (deleteError) {
      setError(deleteError.message || 'No se pudo eliminar la calidad.');
    }
  }

  function actualizarConfiguracion(field, value) {
    setConfiguracion((prev) => ({ ...prev, [field]: value }));
  }

  function actualizarCalidad(index, field, value) {
    setCalidades((prev) => prev.map((calidad, itemIndex) =>
      itemIndex === index ? { ...calidad, [field]: value } : calidad
    ));
  }

  const inputClass = 'w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-tinta focus:border-marca-600 focus:outline-none focus:ring-1 focus:ring-marca-600 disabled:bg-slate-100 disabled:text-slate-500';
  const labelClass = 'mb-1 flex items-center gap-1 text-xs font-medium text-slate-600';
  const alertaMovimiento = mercado.alertaVariacion;
  const cajaNumero = valorNumerico(configuracion.caja_disponible_cop);
  const recomendacion = calculo.recomendacion;
  const COLOR_TITULO = { verde: 'text-emerald-700', amarillo: 'text-amber-700', rojo: 'text-rose-700' };
  const COLOR_COBERTURA = { holgada: 'text-emerald-700', ajustada: 'text-amber-700', deficit: 'text-rose-700' };

  function Etiqueta({ campo, htmlFor, children }) {
    return (
      <label className={labelClass} htmlFor={htmlFor}>
        {children || AYUDA_CAMPOS[campo]?.etiqueta}
        <InfoTip texto={textoAyuda(campo)} etiqueta={`Ayuda: ${AYUDA_CAMPOS[campo]?.etiqueta}`} />
      </label>
    );
  }

  if (cargando) {
    return (
      <div className="space-y-5" aria-label="Cargando simulador">
        <div className="h-9 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-tinta">Simulador de capital</h1>
          <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
            Bolsa, TRM y volumen → precio por kilo, capital, cobertura y brecha
            <InfoTip texto="Precio = (bolsa + diferencial) × TRM ÷ 1000 × (1 − margen). Capital = Σ volumen × precio × (1 + acopio) × (1 + colchón). Las recomendaciones aplican reglas, no pronostican el precio." />
          </p>
        </div>
        <a href="#parametros" className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
          Editar parámetros
        </a>
      </header>

      {alertaMovimiento && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span><strong>Movimiento de bolsa:</strong> {mostrarPorcentaje(mercado.variacionPct, { signo: true })} en {mercado.diasVariacion} días hábiles (umbral {mostrarNumero(mercado.umbralVariacion)} %).</span>
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
          {error.includes('configuracion_compra_cacao') || error.includes('calidades_cacao') ? (
            <span> Aplica la migración actualizada de <code>supabase/schema.sql</code> en el SQL Editor de Supabase y vuelve a cargar.</span>
          ) : null}
        </div>
      )}
      {mensaje && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{mensaje}</div>
      )}

      {/* Resultado */}
      <section aria-label="Capital requerido y recomendación" className="rounded-2xl border border-slate-200 bg-white p-5">
        {calculo.listo ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
              <div className="min-w-[240px] flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Recomendación</p>
                {recomendacion ? (
                  <>
                    <p className={`mt-1 font-display text-3xl font-bold leading-tight ${COLOR_TITULO[recomendacion.semaforo] || 'text-tinta'}`}>{recomendacion.titulo}</p>
                    <p className="mt-1 text-sm text-slate-600">{recomendacion.recomendacion}</p>
                    <p className="mt-1.5 text-xs text-slate-500">
                      Precio {ETIQUETA_NIVEL[calculo.nivelPrecio]?.toLowerCase()} frente a {mercado.ventanaDias} días · caja {ETIQUETA_COBERTURA[calculo.cobertura]?.toLowerCase()}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-sm text-amber-800">
                    Se necesitan al menos 10 cierres de bolsa en la ventana de {mercado.ventanaDias} días para ubicar el precio.
                  </p>
                )}
              </div>
              <dl className="grid min-w-[300px] flex-[2] grid-cols-2 gap-3 2xl:grid-cols-4">
                {[
                  ['Capital requerido', mostrarMillones(calculo.capitalRequerido), 'text-tinta', 'Incluye acopio y colchón.'],
                  ['Cobertura', mostrarPorcentaje(calculo.coberturaPct), COLOR_COBERTURA[calculo.cobertura] || 'text-tinta', 'Caja disponible ÷ capital requerido.'],
                  [calculo.brechaCop > 0 ? 'Falta de caja' : 'Caja de sobra', mostrarMillones(Math.abs(calculo.brechaCop)), calculo.brechaCop > 0 ? 'text-rose-700' : 'text-emerald-700', 'Capital requerido menos caja disponible.'],
                  ['Bolsa máxima', calculo.bolsaMaximaUsdT > 0 ? `US$ ${mostrarNumero(calculo.bolsaMaximaUsdT, { maximumFractionDigits: 0 })}` : 'Sin margen', 'text-tinta', 'Precio de bolsa más alto que la caja puede pagar con el volumen planeado.']
                ].map(([titulo, valor, color, ayuda]) => (
                  <div key={titulo} className="rounded-xl bg-fondo p-3">
                    <dt className="flex items-center gap-1 text-[11px] text-slate-500">{titulo} <InfoTip texto={ayuda} /></dt>
                    <dd className={`mt-0.5 whitespace-nowrap font-display text-xl font-bold tabular-nums ${color}`}>{valor}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div>
                <h2 className="mb-2 font-display text-base font-semibold text-tinta">Capital según el precio de bolsa</h2>
                <CurvaCapital
                  configuracion={configuracion}
                  calidades={calidades}
                  precioActual={precioActual}
                  caja={cajaNumero}
                  bolsaMaxima={calculo.bolsaMaximaUsdT}
                  percentil25={mercado.percentil25}
                  percentil75={mercado.percentil75}
                />
              </div>
              <div>
                <h2 className="mb-2 flex items-center gap-1 font-display text-base font-semibold text-tinta">
                  ¿Y si…? <InfoTip texto="Mueve la bolsa, el dólar o el volumen para ver cómo cambian el capital y la recomendación. Los escenarios no se guardan." />
                </h2>
                <EscenariosCapital
                  configuracion={configuracion}
                  calidades={calidades}
                  precioActual={precioActual}
                  mercado={mercado}
                  reglas={reglasCompra}
                />
              </div>
            </div>

            {calculo.calidades.some((calidad) => calidad.debajoCostoProduccion) && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                El precio de compra queda por debajo del costo de producción en una o más calidades: el productor estaría trabajando a pérdida.
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[940px] text-left text-sm">
                <thead className="text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">Calidad</th>
                    <th className="px-3 py-2 text-right font-medium">Precio compra</th>
                    <th className="px-3 py-2 text-right font-medium">Capital con acopio</th>
                    <th className="px-3 py-2 text-right font-medium">Alcanza la caja</th>
                    <th className="px-3 py-2 text-right font-medium">Margen</th>
                    <th className="px-3 py-2 text-right font-medium">Costo producción</th>
                    <th className="px-3 py-2 font-medium">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 border-t border-slate-200 tabular-nums">
                  {calculo.calidades.map((calidad) => (
                    <tr key={calidad.id || calidad.nombre}>
                      <td className="px-3 py-3 font-semibold text-tinta">
                        {calidad.nombre}
                        {calidad.esMayorMargen && <span className="ml-2 rounded-full bg-marca-50 px-2 py-0.5 text-[11px] font-semibold text-marca-700">Mayor margen</span>}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-tinta">{mostrarPesos(calidad.precioCompraCopKg)}/kg</td>
                      <td className="px-3 py-3 text-right text-slate-600">{mostrarMillones(calidad.capitalConAcopio)}</td>
                      <td className="px-3 py-3 text-right text-slate-600">
                        {mostrarNumero(calidad.kgAlcanzables, { maximumFractionDigits: 0 })} kg
                        <span className="block text-[11px] text-slate-500">toda la caja aquí: {mostrarNumero(calidad.kgMaximosSoloEstaCalidad, { maximumFractionDigits: 0 })} kg</span>
                      </td>
                      <td className="px-3 py-3 text-right text-slate-600">
                        {mostrarPesos(calidad.margenCooperativaCopKg)}/kg
                        <span className="block text-[11px] text-slate-500">{mostrarPorcentaje(calidad.margenPorPesoPct)} por peso</span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        {calidad.costo_produccion_cop_kg === '' || calidad.costo_produccion_cop_kg === null
                          ? <span className="text-slate-400">No informado</span>
                          : <span className={calidad.debajoCostoProduccion ? 'font-semibold text-rose-700' : 'text-slate-600'}>{mostrarPesos(calidad.costo_produccion_cop_kg)}</span>}
                      </td>
                      <td className="px-3 py-3">
                        {calidad.recomendacion ? <Semaforo color={calidad.semaforo} etiqueta={calidad.recomendacion.titulo} /> : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 bg-fondo p-5 text-sm text-slate-600">
            Aún faltan datos para calcular: la cotización de bolsa, la TRM, el margen, la caja, el colchón y al menos una calidad con diferencial, volumen y acopio.
            {' '}<a href="#parametros" className="font-semibold text-marca-700 underline">Completa los parámetros</a>.
          </p>
        )}
      </section>

      {/* Precio internacional */}
      <section aria-label="Precio internacional del cacao" className="space-y-3">
        <PrecioCacaoChart onDataChange={recibirCotizacion} />
        {cotizacionMercado?.londres && <LecturaLondres londres={cotizacionMercado.londres} />}
        {mercado.ultimo && (
          <p className="text-xs text-slate-500">
            Percentiles de {mercado.ventanaDias} días: P25 US$ {mostrarNumero(mercado.percentil25, { maximumFractionDigits: 0 })} · P75 US$ {mostrarNumero(mercado.percentil75, { maximumFractionDigits: 0 })} · {mercado.datosVentana} cierres.
            {cambioDiarioPct !== null && <> Variación diaria {mostrarPorcentaje(cambioDiarioPct, { signo: true })}.</>}
          </p>
        )}
      </section>

      {/* Parámetros */}
      <section id="parametros" aria-label="Parámetros de la cooperativa" className="scroll-mt-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-tinta">Parámetros de la cooperativa</h2>
            <p className="text-xs text-slate-500">Valores provisionales hasta que la cooperativa entregue los reales. Toca ⓘ para ver qué poner en cada campo.</p>
          </div>
          <button type="button" onClick={cargarDatos} disabled={cargando || guardando}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw className="h-4 w-4" /> Recargar
          </button>
        </div>

        {!puedeEditar && (
          <p className="rounded-lg bg-fondo p-3 text-sm text-slate-600">Tu rol permite consultar. Un Analista o Gerente puede editar y guardar los parámetros.</p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[['trm_cop', '0.01'], ['margen_pct', '0.01'], ['caja_disponible_cop', '1'], ['colchon_pct', '0.01']].map(([field, step]) => (
            <div key={field}>
              <Etiqueta campo={field} htmlFor={field} />
              <input id={field} className={inputClass} type="number" min="0" step={step}
                value={configuracion[field]} onChange={(event) => actualizarConfiguracion(field, event.target.value)} disabled={!puedeEditar} />
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 rounded-xl bg-marca-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-marca-800">
            <p className="font-semibold">TRM oficial de hoy</p>
            {trmOficial?.value ? (
              <p className="mt-0.5">
                {mostrarPesos(trmOficial.value, 2)} por USD · vigente del{' '}
                {new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${trmOficial.validFrom.slice(0, 10)}T00:00:00Z`))}
                {' '}al{' '}
                {new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${trmOficial.validTo.slice(0, 10)}T00:00:00Z`))}
                {' '}· Superintendencia Financiera
              </p>
            ) : (
              <p className="mt-0.5">
                {trmOficial?.error || (cotizacionMercado ? 'La TRM oficial no está disponible en este momento.' : 'Consultando la tasa oficial…')}{' '}
                <a href="https://www.datos.gov.co/Econom-a-y-Finanzas/Tasa-de-Cambio-Representativa-del-Mercado-TRM/32sa-8pi3"
                  target="_blank" rel="noopener noreferrer" className="font-semibold underline">Consultar fuente oficial</a>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (trmOficial?.value) {
                actualizarConfiguracion('trm_cop', String(trmOficial.value));
                setMensaje('TRM oficial copiada al parámetro. Guarda los cambios para aplicarla.');
                setError('');
              }
            }}
            disabled={!puedeEditar || !trmOficial?.value}
            className="min-h-[40px] shrink-0 rounded-lg border border-marca-200 bg-white px-3 text-sm font-semibold text-marca-700 hover:bg-marca-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Usar TRM oficial
          </button>
        </div>

        <div>
          <h3 className="flex items-center gap-1 text-sm font-semibold text-tinta">
            Umbrales del recomendador
            <InfoTip texto="Reglas de partida de la contrapropuesta. La cooperativa debe validarlas antes de usarlas para decidir." />
          </h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {CAMPOS_UMBRAL.map(([field, , step]) => (
              <div key={field}>
                <Etiqueta campo={field} htmlFor={field} />
                <input id={field} className={inputClass} type="number" min="0" step={step}
                  value={configuracion[field]} onChange={(event) => actualizarConfiguracion(field, event.target.value)} disabled={!puedeEditar} />
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-tinta">Calidades</h3>
            <button type="button" onClick={() => setCalidades((prev) => [...prev, nuevaCalidad()])} disabled={!puedeEditar}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              <Plus className="h-4 w-4" /> Agregar calidad
            </button>
          </div>
          {calidades.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
              Aún no hay calidades. Agrégalas con los nombres y parámetros que informe la cooperativa.
            </p>
          ) : (
            <div className="space-y-3">
              {calidades.map((calidad, index) => (
                <div key={calidad.id || `calidad-borrador-${index}`} className="grid gap-3 rounded-xl bg-fondo p-3 sm:grid-cols-2 lg:grid-cols-6">
                  {[
                    ['nombre', 'text', 'Ej. Calidad A'],
                    ['diferencial_usd_t', 'number', '0.01'],
                    ['volumen_kg', 'number', '0.001'],
                    ['acopio_pct', 'number', '0.01'],
                    ['costo_produccion_cop_kg', 'number', '0.01']
                  ].map(([field, type, placeholderOrStep]) => (
                    <div key={field}>
                      <Etiqueta campo={field} htmlFor={`calidad-${index}-${field}`} />
                      <input id={`calidad-${index}-${field}`} className={inputClass} type={type}
                        step={type === 'number' ? placeholderOrStep : undefined}
                        value={calidad[field]} placeholder={type === 'text' ? placeholderOrStep : ''}
                        onChange={(event) => actualizarCalidad(index, field, event.target.value)} disabled={!puedeEditar} />
                    </div>
                  ))}
                  <div className="flex items-end">
                    <button type="button" onClick={() => borrarCalidad(calidad)} disabled={!puedeEditar}
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      aria-label={`Eliminar ${calidad.nombre || 'borrador de calidad'}`}>
                      <Trash2 className="h-4 w-4" /> Quitar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {puedeEditar && (
          <div className="flex justify-end">
            <button type="button" onClick={guardarParametros} disabled={guardando}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-marca-600 px-5 text-sm font-semibold text-white hover:bg-marca-700 disabled:opacity-50">
              <Save className="h-4 w-4" /> {guardando ? 'Guardando…' : 'Guardar parámetros'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
