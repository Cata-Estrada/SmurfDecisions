// ==============================================================================
// Noticias del cacao · globo de riesgo
// Cada noticia se ubica en el globo (lat/lng de Gemini o deducida del texto) y
// un arco muestra cómo llega hasta Tumaco. Debajo, la lista y el panel donde el
// analista o el gerente ajustan, validan o descartan (el consultor solo lee).
// ==============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  CheckCircle,
  XCircle,
  ExternalLink,
  Save,
  RefreshCw,
  ShieldAlert,
  Info,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { getAlertas, actualizarAlerta } from '../lib/dataService';
import { AREAS, DRIVERS, EFECTOS_PRECIO, ESTADOS_ALERTA, TIPOS_EVENTO, nombreDriver } from '../lib/catalogos';
import { formatearFechaPublicacion } from '../lib/fechas';
import { calcularPuntaje, normalizarValorEscala } from '../lib/puntaje';
import { useAuth } from '../lib/authContext';
import { ubicarAlerta } from '../lib/ubicacion';
import NivelBadge from '../components/NivelBadge';
import OrigenBadge from '../components/OrigenBadge';
import Globo from '../components/Globo';
import InfoTip from '../components/InfoTip';

const COLOR_NIVEL = { Alto: '#D94A2B', Medio: '#E0A21A', Bajo: '#1F9D74' };
const RANGO_NIVEL = { Alto: 3, Medio: 2, Bajo: 1 };
const COLOR_ARCO = { sube: '#D94A2B', baja: '#1F9D74', neutral: '#E0A21A' };
const TEXTO_EFECTO = {
  sube: 'text-rose-700',
  baja: 'text-emerald-700',
  neutral: 'text-slate-600'
};
const ESTILO_ESTADO = {
  validada: 'bg-emerald-50 text-emerald-800',
  descartada: 'bg-slate-100 text-slate-600',
  pendiente: 'bg-amber-50 text-amber-900',
  sin_clasificar: 'bg-amber-50 text-amber-900'
};

const selectClass = 'w-full min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-sm disabled:bg-slate-100 disabled:text-slate-500';

function cadenaDeImpacto(alerta, lugar) {
  const origen = `${nombreDriver(alerta.factor)}${lugar ? ` en ${lugar}` : ''}`;
  if (alerta.efecto_precio === 'sube') return [origen, 'La bolsa tiende a subir', 'Tu kilo se encarece'];
  if (alerta.efecto_precio === 'baja') return [origen, 'La bolsa tiende a bajar', 'Ventana para comprar más barato'];
  return [origen, 'Sin efecto directo en la bolsa', `Revisar: ${alerta.area || 'compras y acopio'}`];
}

export default function NoticiasAnalizadas() {
  const { empresa, empresaId, permisos } = useAuth();
  const [alertas, setAlertas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [alertaSeleccionada, setAlertaSeleccionada] = useState(null);
  const [errorCarga, setErrorCarga] = useState('');

  const [filtroTexto, setFiltroTexto] = useState('');
  const [filtroFactor, setFiltroFactor] = useState('');
  const [filtroNivel, setFiltroNivel] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroEfecto, setFiltroEfecto] = useState('');

  const [formEdicion, setFormEdicion] = useState({
    probabilidad: null,
    impacto: null,
    factor: '',
    area: '',
    tipo_evento: '',
    efecto_precio: '',
    estado: ''
  });
  const [mensajePersistencia, setMensajePersistencia] = useState(null);

  async function cargarAlertas() {
    setCargando(true);
    setErrorCarga('');
    try {
      const { data } = await getAlertas(empresaId);
      setAlertas(data);
      if (data.length > 0) {
        const primera = [...data].sort((a, b) => (b.puntaje || 0) - (a.puntaje || 0))[0];
        seleccionarAlerta(primera);
      } else {
        setAlertaSeleccionada(null);
      }
    } catch (error) {
      setErrorCarga(error.message);
      setAlertas([]);
      setAlertaSeleccionada(null);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarAlertas();
  }, [empresaId]);

  function seleccionarAlerta(alerta) {
    setAlertaSeleccionada(alerta);
    setMensajePersistencia(null);
    setFormEdicion({
      probabilidad: normalizarValorEscala(alerta.probabilidad),
      impacto: normalizarValorEscala(alerta.impacto),
      factor: alerta.factor,
      area: alerta.area,
      tipo_evento: alerta.tipo_evento,
      efecto_precio: alerta.efecto_precio || '',
      estado: alerta.estado
    });
  }

  const alertasFiltradas = useMemo(() => alertas.filter((a) => {
    if (filtroFactor && a.factor !== filtroFactor) return false;
    if (filtroNivel && a.nivel !== filtroNivel) return false;
    if (filtroEstado && a.estado !== filtroEstado) return false;
    if (filtroEfecto && a.efecto_precio !== filtroEfecto) return false;
    if (filtroTexto) {
      const q = filtroTexto.toLowerCase();
      if (!a.titulo?.toLowerCase().includes(q) &&
          !a.resumen?.toLowerCase().includes(q) &&
          !a.fuente?.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [alertas, filtroFactor, filtroNivel, filtroEstado, filtroEfecto, filtroTexto]);

  const ubicaciones = useMemo(() => {
    const mapa = new Map();
    alertas.forEach((a) => mapa.set(a.id, ubicarAlerta(a)));
    return mapa;
  }, [alertas]);

  // Un punto por lugar: color del nivel más alto, late si hay alguno alto.
  const lugares = useMemo(() => {
    const grupos = new Map();
    alertasFiltradas.forEach((a) => {
      const u = ubicaciones.get(a.id);
      if (!u) return;
      const clave = `${u.lat.toFixed(1)},${u.lng.toFixed(1)}`;
      const g = grupos.get(clave) || { clave, nombre: u.nombre, lat: u.lat, lng: u.lng, alertas: [] };
      g.alertas.push(a);
      grupos.set(clave, g);
    });
    return [...grupos.values()].map((g) => {
      const peor = g.alertas.reduce((m, a) => ((RANGO_NIVEL[a.nivel] || 0) > (RANGO_NIVEL[m.nivel] || 0) ? a : m), g.alertas[0]);
      return {
        ...g,
        cantidad: g.alertas.length,
        color: COLOR_NIVEL[peor.nivel] || '#9FB0BC',
        pulsa: peor.nivel === 'Alto',
        etiqueta: `${g.alertas.length} ${g.alertas.length === 1 ? 'noticia' : 'noticias'}`
      };
    });
  }, [alertasFiltradas, ubicaciones]);

  const ubicacionSel = alertaSeleccionada ? ubicaciones.get(alertaSeleccionada.id) : null;
  const claveSel = ubicacionSel ? `${ubicacionSel.lat.toFixed(1)},${ubicacionSel.lng.toFixed(1)}` : null;

  function seleccionarLugar(clave) {
    const lugar = lugares.find((l) => l.clave === clave);
    if (!lugar) return;
    const mejor = [...lugar.alertas].sort((a, b) => (b.puntaje || 0) - (a.puntaje || 0))[0];
    seleccionarAlerta(mejor);
  }

  const calificacionCompleta = formEdicion.probabilidad !== null && formEdicion.impacto !== null;
  const calculoEnVivo = calificacionCompleta ? calcularPuntaje(formEdicion.probabilidad, formEdicion.impacto) : null;

  async function handleGuardarAjustes() {
    if (!alertaSeleccionada) return;
    if (!calificacionCompleta) {
      setMensajePersistencia({ tipo: 'warning', texto: 'Asigna probabilidad e impacto (de 1 a 5) antes de guardar.' });
      return;
    }
    setGuardando(true);
    setMensajePersistencia(null);
    const campos = {
      probabilidad: formEdicion.probabilidad,
      impacto: formEdicion.impacto,
      factor: formEdicion.factor,
      area: formEdicion.area,
      tipo_evento: formEdicion.tipo_evento,
      efecto_precio: formEdicion.efecto_precio || null,
      estado: formEdicion.estado
    };
    try {
      const res = await actualizarAlerta(alertaSeleccionada.id, empresaId, campos);
      setAlertas((prev) => prev.map((a) => (a.id === res.data.id ? res.data : a)));
      setAlertaSeleccionada(res.data);
      setMensajePersistencia({ tipo: 'success', texto: 'Cambio guardado.' });
    } catch (error) {
      setMensajePersistencia({ tipo: 'warning', texto: error.message });
    } finally {
      setGuardando(false);
    }
  }

  async function handleCambiarEstadoRapido(nuevoEstado) {
    if (!alertaSeleccionada) return;
    setGuardando(true);
    setMensajePersistencia(null);
    try {
      const res = await actualizarAlerta(alertaSeleccionada.id, empresaId, { estado: nuevoEstado });
      setAlertas((prev) => prev.map((a) => (a.id === res.data.id ? res.data : a)));
      setAlertaSeleccionada(res.data);
      setFormEdicion((prev) => ({ ...prev, estado: nuevoEstado }));
      setMensajePersistencia({ tipo: 'success', texto: `Noticia marcada como ${nuevoEstado}.` });
    } catch (error) {
      setMensajePersistencia({ tipo: 'warning', texto: error.message });
    } finally {
      setGuardando(false);
    }
  }

  const sel = alertaSeleccionada;
  const cadena = sel ? cadenaDeImpacto(sel, ubicacionSel?.nombre) : [];
  const efectoSel = sel ? EFECTOS_PRECIO[sel.efecto_precio] : null;
  const sinLugar = alertasFiltradas.filter((a) => !ubicaciones.get(a.id)).length;
  const soloLectura = !permisos.puedeEditarRiesgos;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-tinta">Noticias</h1>
          <p className="mt-1 text-sm text-slate-500">
            {alertasFiltradas.length} {alertasFiltradas.length === 1 ? 'evento' : 'eventos'} que pueden mover tu precio
          </p>
        </div>
        <button
          onClick={cargarAlertas}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          Refrescar
        </button>
      </header>

      {errorCarga && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{errorCarga}</div>
      )}

      {/* Filtros */}
      <div className="space-y-3">
        <div role="group" aria-label="Filtrar por driver" className="flex flex-wrap gap-2">
          {[{ codigo: '', nombre: 'Todos' }, ...DRIVERS].map((d) => {
            const activo = filtroFactor === d.codigo;
            return (
              <button
                key={d.codigo || 'todos'}
                type="button"
                aria-pressed={activo}
                onClick={() => setFiltroFactor(d.codigo)}
                className={`min-h-[36px] rounded-full border px-3.5 text-sm transition-colors ${
                  activo
                    ? 'border-tinta bg-tinta font-semibold text-white'
                    : 'border-slate-300 bg-white font-medium text-slate-600 hover:border-slate-400'
                }`}
              >
                {d.nombre}
              </button>
            );
          })}
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Buscar noticias"
              placeholder="Buscar en título, resumen o fuente"
              value={filtroTexto}
              onChange={(e) => setFiltroTexto(e.target.value)}
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm"
            />
          </div>
          <select aria-label="Nivel" value={filtroNivel} onChange={(e) => setFiltroNivel(e.target.value)} className={selectClass}>
            <option value="">Todos los niveles</option>
            <option value="Alto">Alto (15–25)</option>
            <option value="Medio">Medio (8–14)</option>
            <option value="Bajo">Bajo (1–7)</option>
          </select>
          <select aria-label="Estado" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className={selectClass}>
            <option value="">Todos los estados</option>
            {ESTADOS_ALERTA.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
          <select aria-label="Efecto en el precio" value={filtroEfecto} onChange={(e) => setFiltroEfecto(e.target.value)} className={selectClass}>
            <option value="">Todo efecto en el precio</option>
            {Object.entries(EFECTOS_PRECIO).map(([codigo, efecto]) => <option key={codigo} value={codigo}>{efecto.etiqueta}</option>)}
          </select>
        </div>
      </div>

      {/* Globo + resumen de la noticia */}
      <section aria-label="Mapa de noticias" className="flex flex-wrap items-center gap-6 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mx-auto flex w-full max-w-[340px] min-w-[240px] flex-1 flex-col gap-2">
          <Globo
            lugares={lugares}
            seleccionado={claveSel}
            onSeleccionar={seleccionarLugar}
            arcoColor={COLOR_ARCO[sel?.efecto_precio] || '#E0A21A'}
          />
          <div className="flex flex-wrap justify-center gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#D94A2B]" />Alto</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#E0A21A]" />Medio</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#1F9D74]" />Bajo</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rotate-45 bg-tinta" />Tu bodega</span>
          </div>
          {sinLugar > 0 && (
            <p className="text-center text-[11px] text-slate-500">{sinLugar} sin lugar identificable (solo en la lista)</p>
          )}
        </div>

        {sel ? (
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <NivelBadge nivel={sel.nivel} puntaje={sel.puntaje} size="sm" />
              <span>{nombreDriver(sel.factor)}</span>
              {ubicacionSel && <><span>·</span><span>{ubicacionSel.nombre}</span></>}
              <span>·</span>
              <span>{formatearFechaPublicacion(sel.fecha_publicacion)}</span>
            </div>
            <h2 className="font-display text-xl font-medium leading-snug text-tinta">{sel.titulo}</h2>
            <div>
              <p className="mb-2 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Cómo te llega
                <InfoTip texto="Lectura rápida a partir del driver y del efecto esperado en el precio. El análisis completo está en el resumen." />
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {cadena.map((paso, i) => (
                  <React.Fragment key={paso}>
                    {i > 0 && <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />}
                    <span className={`rounded-lg border px-3 py-2 text-sm ${
                      i === cadena.length - 1
                        ? 'border-marca-200 bg-marca-50 font-semibold text-marca-700'
                        : 'border-slate-200 bg-fondo text-slate-700'
                    }`}>
                      {paso}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </div>
            {sel.resumen && <p className="text-sm leading-relaxed text-slate-600">{sel.resumen}</p>}
            {sel.explicacion && (
              <p className="text-sm leading-relaxed text-slate-600"><strong className="text-tinta">Por qué importa para {empresa}:</strong> {sel.explicacion}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              {efectoSel && <span className={`font-semibold ${TEXTO_EFECTO[sel.efecto_precio]}`}>{efectoSel.etiqueta}</span>}
              {sel.fuente && <span>Fuente: {sel.fuente}</span>}
              {sel.enlace && (
                <a href={sel.enlace} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-marca-700 hover:text-marca-800">
                  <ExternalLink className="h-3.5 w-3.5" /> Ver noticia original
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-[1_1_380px] flex-col items-center justify-center p-8 text-center text-slate-500">
            <Info className="mb-2 h-8 w-8 stroke-1" />
            <p className="text-sm">{cargando ? 'Cargando noticias…' : 'No hay noticias para mostrar.'}</p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Lista */}
        <section aria-label="Lista de noticias" className="flex flex-col rounded-2xl border border-slate-200 bg-white lg:col-span-7">
          <div className="border-b border-slate-200 px-5 py-3 text-sm font-semibold text-tinta">
            Noticias ({alertasFiltradas.length})
          </div>
          <div className="max-h-[680px] divide-y divide-slate-100 overflow-y-auto">
            {alertasFiltradas.length === 0 ? (
              <p className="p-12 text-center text-sm text-slate-500">Ninguna noticia coincide con los filtros.</p>
            ) : (
              alertasFiltradas.map((alerta) => {
                const activa = sel?.id === alerta.id;
                const lugar = ubicaciones.get(alerta.id);
                const efecto = EFECTOS_PRECIO[alerta.efecto_precio];
                return (
                  <button
                    key={alerta.id}
                    type="button"
                    onClick={() => seleccionarAlerta(alerta)}
                    aria-pressed={activa}
                    className={`block w-full px-5 py-4 text-left transition-colors ${activa ? 'bg-marca-50' : 'hover:bg-slate-50'}`}
                  >
                    <span className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: COLOR_NIVEL[alerta.nivel] || '#9FB0BC' }} aria-hidden="true" />
                      <span className="truncate">{lugar?.nombre || 'Sin lugar'} · {formatearFechaPublicacion(alerta.fecha_publicacion)}</span>
                      <span className="ml-auto font-semibold tabular-nums text-tinta">{alerta.puntaje ?? '—'}</span>
                    </span>
                    <span className="mt-1.5 block text-sm font-medium leading-snug text-tinta line-clamp-2">{alerta.titulo}</span>
                    <span className="mt-2 flex flex-wrap gap-1.5 text-xs">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{nombreDriver(alerta.factor)}</span>
                      {efecto && <span className={`rounded-full bg-slate-100 px-2 py-0.5 font-medium ${TEXTO_EFECTO[alerta.efecto_precio]}`}>{efecto.etiqueta}</span>}
                      <span className={`rounded-full px-2 py-0.5 font-medium ${ESTILO_ESTADO[alerta.estado] || 'bg-slate-100 text-slate-600'}`}>{alerta.estado}</span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Ajuste y validación */}
        <section aria-label="Calificación de la noticia" className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
          {sel ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-tinta">Calificación</h2>
                <div className="flex items-center gap-2">
                  <OrigenBadge origen={sel.origen} />
                  {soloLectura && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">Solo lectura</span>}
                </div>
              </div>

              {soloLectura && (
                <p className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  Para ajustar o validar se necesita el rol Analista o Gerente.
                </p>
              )}

              <div className="grid grid-cols-2 gap-4 rounded-xl bg-fondo p-4">
                {[
                  ['probabilidad', 'Probabilidad', 'Qué tan probable es que el hecho afecte el mercado (1 a 5).'],
                  ['impacto', 'Impacto', 'Qué tanto movería el precio o la operación si pasa (1 a 5).']
                ].map(([campo, etiqueta, ayuda]) => (
                  <div key={campo}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1 text-slate-600">{etiqueta} <InfoTip texto={ayuda} /></span>
                      <strong className="text-tinta">{formEdicion[campo] === null ? 'Sin asignar' : `${formEdicion[campo]} / 5`}</strong>
                    </div>
                    {formEdicion[campo] === null ? (
                      <select
                        aria-label={etiqueta}
                        value=""
                        onChange={(e) => setFormEdicion({ ...formEdicion, [campo]: e.target.value ? parseInt(e.target.value, 10) : null })}
                        className={selectClass}
                        disabled={soloLectura}
                      >
                        <option value="">De 1 a 5</option>
                        {[1, 2, 3, 4, 5].map((v) => <option key={v} value={v}>{v}</option>)}
                      </select>
                    ) : (
                      <input
                        aria-label={etiqueta}
                        type="range"
                        min="1"
                        max="5"
                        value={formEdicion[campo]}
                        onChange={(e) => setFormEdicion({ ...formEdicion, [campo]: parseInt(e.target.value, 10) })}
                        className="w-full accent-marca-600 disabled:opacity-50"
                        disabled={soloLectura}
                      />
                    )}
                  </div>
                ))}
                <div className="col-span-2 flex items-center justify-between border-t border-slate-200 pt-3 text-sm">
                  <span className="text-slate-500">Puntaje</span>
                  {calculoEnVivo ? (
                    <span className="flex items-center gap-2">
                      <span className="tabular-nums text-slate-600">{formEdicion.probabilidad} × {formEdicion.impacto} =</span>
                      <NivelBadge nivel={calculoEnVivo.nivel} puntaje={calculoEnVivo.puntaje} size="sm" />
                      {calculoEnVivo.prioritaria && <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[11px] font-semibold text-rose-800">Prioritaria</span>}
                    </span>
                  ) : (
                    <span className="text-slate-500">Asigna ambos valores</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <label className="block">
                  <span className="mb-1 block text-slate-600">Driver</span>
                  <select value={formEdicion.factor || ''} onChange={(e) => setFormEdicion({ ...formEdicion, factor: e.target.value })} className={selectClass} disabled={soloLectura}>
                    <option value="" disabled>Selecciona</option>
                    {DRIVERS.map((d) => <option key={d.codigo} value={d.codigo}>{d.nombre}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-slate-600">Área responsable</span>
                  <select value={formEdicion.area || ''} onChange={(e) => setFormEdicion({ ...formEdicion, area: e.target.value })} className={selectClass} disabled={soloLectura}>
                    <option value="" disabled>Selecciona</option>
                    {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-slate-600">Tipo de evento</span>
                  <select value={formEdicion.tipo_evento || ''} onChange={(e) => setFormEdicion({ ...formEdicion, tipo_evento: e.target.value })} className={selectClass} disabled={soloLectura}>
                    <option value="" disabled>Selecciona</option>
                    {TIPOS_EVENTO.map((t) => <option key={t.codigo} value={t.codigo}>{t.nombre}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-slate-600">Efecto en el precio</span>
                  <select value={formEdicion.efecto_precio || ''} onChange={(e) => setFormEdicion({ ...formEdicion, efecto_precio: e.target.value })} className={selectClass} disabled={soloLectura}>
                    <option value="">Sin definir</option>
                    {Object.entries(EFECTOS_PRECIO).map(([codigo, efecto]) => <option key={codigo} value={codigo}>{efecto.etiqueta}</option>)}
                  </select>
                </label>
              </div>

              <button
                onClick={handleGuardarAjustes}
                disabled={guardando || !calificacionCompleta || soloLectura}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-tinta text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                title={soloLectura ? 'Requiere rol de Analista o Gerente' : ''}
              >
                <Save className="h-4 w-4" />
                {guardando ? 'Guardando…' : 'Guardar calificación'}
              </button>

              <div className="flex gap-2">
                <button
                  onClick={() => handleCambiarEstadoRapido('validada')}
                  disabled={guardando || sel.estado === 'validada' || soloLectura}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-marca-600 text-sm font-semibold text-white hover:bg-marca-700 disabled:opacity-40"
                >
                  <CheckCircle className="h-4 w-4" />
                  Validar
                </button>
                <button
                  onClick={() => handleCambiarEstadoRapido('descartada')}
                  disabled={guardando || sel.estado === 'descartada' || soloLectura}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <XCircle className="h-4 w-4" />
                  Descartar
                </button>
              </div>

              {mensajePersistencia && (
                <div
                  role="status"
                  className={`flex items-start gap-2 rounded-lg p-3 text-sm ${
                    mensajePersistencia.tipo === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'
                  }`}
                >
                  {mensajePersistencia.tipo === 'success'
                    ? <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
                  <span>{mensajePersistencia.texto}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-slate-500">
              <Info className="mb-2 h-8 w-8 stroke-1" />
              <p className="text-sm">Selecciona una noticia para ver y ajustar su calificación.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
