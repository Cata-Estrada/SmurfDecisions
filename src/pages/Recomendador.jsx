// ==============================================================================
// Recomendador de momento de compra · Coagropacífico
// Cruza la posición del precio (P25/P75), la cobertura de caja y las alertas
// para dar una acción por calidad. Las reglas son editables por el gerente.
// ==============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Lightbulb, RotateCcw, ShieldAlert, XCircle } from 'lucide-react';
import { useAuth } from '../lib/authContext';
import { usePanelCompra } from '../lib/useCompraCacao';
import {
  actualizarDecisionAlerta,
  getDatosCompraCacao,
  getPlanCompras,
  getReglas,
  guardarReglaCompra
} from '../lib/dataService';
import { ETIQUETA_COBERTURA, ETIQUETA_NIVEL, REGLAS_COMPRA_PREDETERMINADAS } from '../lib/compraCacao';
import { EFECTOS_PRECIO, nombreDriver, nombreTipoEvento } from '../lib/catalogos';
import { formatearFechaPublicacion } from '../lib/fechas';
import { mostrarMillones, mostrarNumero, mostrarPesos, mostrarPorcentaje } from '../lib/formato';
import Semaforo from '../components/Semaforo';
import NivelBadge from '../components/NivelBadge';
import InfoTip from '../components/InfoTip';

const NIVELES = ['bajo', 'medio', 'alto'];
const COBERTURAS = ['deficit', 'ajustada', 'holgada'];
const RANGO_COBERTURA = { deficit: 'menos de 100 %', ajustada: '100 – 120 %', holgada: 'más de 120 %' };
const RANGO_NIVEL = { bajo: 'bajo el P25', medio: 'P25 – P75', alto: 'sobre el P75' };
const DIAS_SENALES = 14;
const TINTE = {
  verde: 'bg-emerald-50 text-emerald-800',
  amarillo: 'bg-amber-50 text-amber-900',
  rojo: 'bg-rose-50 text-rose-800'
};
const COLUMNAS = [
  { decision: 'pendiente', titulo: 'Por decidir' },
  { decision: 'aceptada', titulo: 'Aceptadas' },
  { decision: 'descartada', titulo: 'Descartadas' }
];

function Tarjeta({ className = '', children, ...props }) {
  return <section className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`} {...props}>{children}</section>;
}

function Dato({ titulo, valor, detalle, destacado = false }) {
  return (
    <Tarjeta>
      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{titulo}</p>
      <p className={`mt-1 font-display text-xl font-bold ${destacado ? 'text-rose-700' : 'text-tinta'}`}>{valor}</p>
      {detalle && <p className="mt-1 text-xs text-slate-500">{detalle}</p>}
    </Tarjeta>
  );
}

function EditorRegla({ regla, puedeEditar, onGuardar }) {
  const [borrador, setBorrador] = useState(regla);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => { setBorrador(regla); setMensaje(null); }, [regla]);

  async function guardar() {
    setGuardando(true);
    setMensaje(null);
    try {
      await onGuardar(borrador);
      setMensaje({ ok: true, texto: 'Regla guardada.' });
    } catch (errorGuardado) {
      setMensaje({ ok: false, texto: errorGuardado.message });
    } finally {
      setGuardando(false);
    }
  }

  const cambio = borrador.titulo !== regla.titulo || borrador.recomendacion !== regla.recomendacion || borrador.semaforo !== regla.semaforo;
  const campo = 'w-full rounded-lg border border-slate-300 bg-white px-3 text-sm disabled:bg-slate-50 disabled:text-slate-600';

  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-display text-base font-semibold text-tinta">
        Precio {ETIQUETA_NIVEL[regla.nivel_precio].toLowerCase()} · caja {ETIQUETA_COBERTURA[regla.cobertura].toLowerCase()}
      </h3>
      <label className="block text-sm">
        <span className="mb-1 block text-slate-600">Título de la regla</span>
        <input value={borrador.titulo} onChange={(e) => setBorrador({ ...borrador, titulo: e.target.value })}
          disabled={!puedeEditar} className={`${campo} min-h-[40px]`} />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-slate-600">Recomendación</span>
        <textarea value={borrador.recomendacion} onChange={(e) => setBorrador({ ...borrador, recomendacion: e.target.value })}
          rows={3} disabled={!puedeEditar} className={`${campo} py-2`} />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-slate-600">Color del semáforo</span>
        <select value={borrador.semaforo} onChange={(e) => setBorrador({ ...borrador, semaforo: e.target.value })}
          disabled={!puedeEditar} className={`${campo} min-h-[40px]`}>
          <option value="verde">Verde</option>
          <option value="amarillo">Amarillo</option>
          <option value="rojo">Rojo</option>
        </select>
      </label>
      {puedeEditar ? (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={guardar}
            disabled={guardando || !cambio || !borrador.titulo.trim() || !borrador.recomendacion.trim()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-marca-600 px-4 text-sm font-semibold text-white hover:bg-marca-700 disabled:opacity-40">
            <Check className="h-4 w-4" /> {guardando ? 'Guardando…' : 'Guardar regla'}
          </button>
          {cambio && (
            <button type="button" onClick={() => setBorrador(regla)} className="text-sm text-slate-500 hover:text-tinta">Deshacer</button>
          )}
          {mensaje && <span role="status" className={`text-sm ${mensaje.ok ? 'text-emerald-700' : 'text-rose-700'}`}>{mensaje.texto}</span>}
        </div>
      ) : (
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <ShieldAlert className="h-3.5 w-3.5" /> Solo el Gerente puede editar las reglas.
        </p>
      )}
    </div>
  );
}

export default function Recomendador() {
  const { empresaId, rol, permisos } = useAuth();
  const panel = usePanelCompra(empresaId);
  const [reglasCompra, setReglasCompra] = useState([]);
  const [reglasNoticias, setReglasNoticias] = useState({});
  const [plan, setPlan] = useState([]);
  const [alertas, setAlertas] = useState([]);
  const [procesandoId, setProcesandoId] = useState(null);
  const [error, setError] = useState('');
  const [celda, setCelda] = useState(null);

  useEffect(() => {
    if (!empresaId) return;
    Promise.all([getDatosCompraCacao(empresaId), getReglas(empresaId), getPlanCompras(empresaId)])
      .then(([datos, reglas, tramos]) => {
        setReglasCompra(datos.reglasCompra);
        setReglasNoticias(reglas.data);
        setPlan(tramos);
      })
      .catch((errorCarga) => setError(errorCarga.message));
  }, [empresaId]);

  useEffect(() => setAlertas(panel.alertas), [panel.alertas]);

  const matriz = useMemo(() => {
    const lista = reglasCompra.length > 0 ? reglasCompra : REGLAS_COMPRA_PREDETERMINADAS;
    return Object.fromEntries(lista.map((r) => [`${r.nivel_precio}|${r.cobertura}`, r]));
  }, [reglasCompra]);

  const pendientePorCalidad = useMemo(() => {
    const totales = {};
    for (const tramo of plan) {
      if (tramo.estado !== 'planeado') continue;
      totales[tramo.calidad_id] = (totales[tramo.calidad_id] || 0) + Number(tramo.volumen_kg);
    }
    return totales;
  }, [plan]);

  async function guardarRegla(regla) {
    const guardada = await guardarReglaCompra(empresaId, regla);
    setReglasCompra((prev) => {
      const resto = prev.filter((r) => !(r.nivel_precio === guardada.nivel_precio && r.cobertura === guardada.cobertura));
      return [...resto, guardada];
    });
    panel.recargar();
  }

  async function cambiarDecision(id, decision) {
    setProcesandoId(id);
    setError('');
    try {
      await actualizarDecisionAlerta(id, empresaId, decision);
      setAlertas((prev) => prev.map((a) => (a.id === id ? { ...a, decision } : a)));
    } catch (errorDecision) {
      setError(errorDecision.message);
    } finally {
      setProcesandoId(null);
    }
  }

  if (panel.cargando) {
    return (
      <div className="space-y-5" aria-label="Cargando recomendador">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-4">{[1, 2, 3, 4].map((k) => <div key={k} className="h-24 animate-pulse rounded-2xl bg-slate-200" />)}</div>
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const { calculo, mercado } = panel;
  const claveHoy = calculo.nivelPrecio && calculo.cobertura ? `${calculo.nivelPrecio}|${calculo.cobertura}` : null;
  const claveSel = celda || claveHoy || 'medio|ajustada';
  const reglaSel = matriz[claveSel];
  const puedeEditar = permisos.puedeGestionarReglas && reglasCompra.length > 0;

  const desde = Date.now() - DIAS_SENALES * 86400000;
  const recientes = alertas.filter((a) => a.estado === 'validada' && new Date(a.fecha_publicacion || a.creada_en).getTime() >= desde);
  const porValidar = alertas.filter((a) => ['pendiente', 'sin_clasificar'].includes(a.estado) && new Date(a.fecha_publicacion || a.creada_en).getTime() >= desde).length;
  const sube = recientes.filter((a) => a.efecto_precio === 'sube').length;
  const baja = recientes.filter((a) => a.efecto_precio === 'baja').length;
  const senal = recientes.length === 0 ? 'Sin validadas' : sube > baja ? 'Presión al alza' : baja > sube ? 'Presión a la baja' : 'Señales mixtas';
  const validadas = alertas.filter((a) => a.estado === 'validada');

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight text-tinta">Recomendador</h1>
        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
          Momento de compra según precio y caja
          <InfoTip texto="Son reglas de partida que la cooperativa debe validar, no pronósticos. Cruzan la posición del precio frente a sus percentiles con la cobertura de caja." />
        </p>
      </header>

      {(panel.error || panel.errorMercado || error) && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {panel.error || error || panel.errorMercado}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Dato titulo="Posición del precio" valor={ETIQUETA_NIVEL[mercado.nivelPrecio] || '—'}
          detalle={`P25 US$ ${mostrarNumero(mercado.percentil25, { maximumFractionDigits: 0 })} · P75 US$ ${mostrarNumero(mercado.percentil75, { maximumFractionDigits: 0 })} (${mercado.ventanaDias} días)`} />
        <Dato titulo="Movimiento reciente" valor={mostrarPorcentaje(mercado.variacionPct, { signo: true })} destacado={mercado.alertaVariacion}
          detalle={`En ${mercado.diasVariacion} días hábiles · alerta sobre ${mostrarNumero(mercado.umbralVariacion)} %`} />
        <Dato titulo="Cobertura de caja"
          valor={`${ETIQUETA_COBERTURA[calculo.cobertura] || '—'}${calculo.coberturaPct != null ? ` · ${mostrarPorcentaje(calculo.coberturaPct)}` : ''}`}
          detalle={`Capital ${mostrarMillones(calculo.capitalRequerido)} · Caja ${mostrarMillones(panel.configuracion.caja_disponible_cop)}`} />
        <Dato titulo={`Noticias (${DIAS_SENALES} días)`} valor={senal}
          detalle={`${sube} al alza · ${baja} a la baja${porValidar > 0 ? ` · ${porValidar} por validar` : ''}`} />
      </div>

      {/* Matriz de reglas */}
      <div className="grid gap-5 lg:grid-cols-5">
        <Tarjeta className="lg:col-span-3" aria-label="Reglas del recomendador">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-tinta">Precio × cobertura de caja</h2>
            <span className="text-xs text-slate-500">Toca una casilla para ver su regla</span>
          </div>
          <div className="mt-4 grid grid-cols-[96px_repeat(3,minmax(0,1fr))] gap-1.5">
            <span />
            {COBERTURAS.map((c) => (
              <span key={c} className="text-center text-[11px] leading-tight text-slate-500">
                <strong className="block text-slate-700">{ETIQUETA_COBERTURA[c]}</strong>{RANGO_COBERTURA[c]}
              </span>
            ))}
            {NIVELES.map((nivel) => (
              <React.Fragment key={nivel}>
                <span className="flex flex-col justify-center text-xs text-slate-700">
                  <strong>Precio {ETIQUETA_NIVEL[nivel].toLowerCase()}</strong>
                  <span className="text-[11px] text-slate-500">{RANGO_NIVEL[nivel]}</span>
                </span>
                {COBERTURAS.map((cobertura) => {
                  const clave = `${nivel}|${cobertura}`;
                  const regla = matriz[clave];
                  const esHoy = clave === claveHoy;
                  const elegida = clave === claveSel;
                  return (
                    <button
                      key={clave}
                      type="button"
                      onClick={() => setCelda(clave)}
                      aria-pressed={elegida}
                      className={`relative min-h-[64px] rounded-xl px-2 py-2.5 text-sm font-semibold leading-tight ${TINTE[regla?.semaforo] || 'bg-slate-50 text-slate-600'} ${
                        elegida ? 'ring-2 ring-tinta' : 'hover:brightness-[.97]'
                      }`}
                    >
                      {esHoy && <span className="absolute -top-2 right-1 rounded-full bg-tinta px-1.5 text-[10px] font-semibold text-white">HOY</span>}
                      {regla?.titulo || '—'}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
          <p className="mt-4 flex items-start gap-1.5 text-xs text-slate-500">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Si el precio de compra de una calidad queda bajo su costo de producción, esa calidad pasa a rojo (precio de equilibrio).
          </p>
        </Tarjeta>

        <Tarjeta className="lg:col-span-2" aria-label="Regla seleccionada">
          {reglaSel ? <EditorRegla regla={reglaSel} puedeEditar={puedeEditar} onGuardar={guardarRegla} /> : <p className="text-sm text-slate-500">Sin regla.</p>}
        </Tarjeta>
      </div>

      {/* Por calidad */}
      <section aria-label="Ventana de compra por calidad">
        <h2 className="mb-3 font-display text-lg font-semibold text-tinta">Ventana de compra por calidad</h2>
        {calculo.calidades.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No hay calidades registradas.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {calculo.calidades.map((calidad) => (
              <article key={calidad.id || calidad.nombre}
                className={`flex flex-col rounded-2xl border p-5 ${calidad.debajoCostoProduccion ? 'border-rose-200 bg-rose-50/40' : 'border-slate-200 bg-white'}`}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-tinta">
                    {calidad.nombre}
                    {calidad.esMayorMargen && <span className="ml-2 rounded-full bg-marca-50 px-2 py-0.5 text-[11px] font-semibold text-marca-700">Mayor margen</span>}
                  </h3>
                  {calidad.semaforo && <Semaforo color={calidad.semaforo} />}
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-tinta">
                  {calidad.lista ? `${mostrarPesos(calidad.precioCompraCopKg)}/kg` : 'Datos incompletos'}
                </p>
                {calidad.percentil25CopKg != null && (
                  <p className="text-xs text-slate-500">Rango habitual {mostrarPesos(calidad.percentil25CopKg)} – {mostrarPesos(calidad.percentil75CopKg)}</p>
                )}
                {calidad.recomendacion ? (
                  <div className="mt-3 flex-1 rounded-xl bg-fondo p-3 text-sm text-slate-700">
                    <p className="font-semibold text-tinta">{calidad.recomendacion.titulo}</p>
                    <p className="mt-1 leading-relaxed">{calidad.recomendacion.recomendacion}</p>
                  </div>
                ) : (
                  <p className="mt-3 flex-1 text-sm text-slate-500">Sin recomendación: faltan datos de precio o parámetros.</p>
                )}
                <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
                  <div><dt className="text-slate-500">Volumen del cálculo</dt><dd className="font-semibold text-tinta">{mostrarNumero(calidad.volumen_kg)} kg</dd></div>
                  <div><dt className="text-slate-500">Pendiente en el plan</dt><dd className="font-semibold text-tinta">{mostrarNumero(pendientePorCalidad[calidad.id] || 0)} kg</dd></div>
                  <div>
                    <dt className="text-slate-500">Alcanza la caja</dt>
                    <dd className="font-semibold text-tinta">{calidad.kgAlcanzables != null ? `${mostrarNumero(calidad.kgAlcanzables, { maximumFractionDigits: 0 })} kg` : '—'}</dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-0.5 text-slate-500">Toda la caja aquí <InfoTip texto="Kilos de esta calidad que se podrían pagar si toda la caja (descontado el colchón) se usara solo en ella." /></dt>
                    <dd className="font-semibold text-tinta">{calidad.kgMaximosSoloEstaCalidad != null ? `${mostrarNumero(calidad.kgMaximosSoloEstaCalidad, { maximumFractionDigits: 0 })} kg` : '—'}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Margen de la cooperativa</dt>
                    <dd className="font-semibold text-tinta">
                      {calidad.margenCooperativaCopKg != null
                        ? `${mostrarPesos(calidad.margenCooperativaCopKg)}/kg · ${mostrarPorcentaje(calidad.margenPorPesoPct)} por peso invertido`
                        : '—'}
                    </dd>
                  </div>
                  {calidad.margenProductorCopKg != null && (
                    <div className="col-span-2">
                      <dt className="text-slate-500">Precio menos costo de producción</dt>
                      <dd className={`font-semibold ${calidad.debajoCostoProduccion ? 'text-rose-700' : 'text-tinta'}`}>{mostrarPesos(calidad.margenProductorCopKg)}/kg</dd>
                    </div>
                  )}
                </dl>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Decisiones */}
      <section aria-label="Decisiones sobre alertas validadas" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-1 font-display text-lg font-semibold text-tinta">
            Decisiones sobre noticias validadas
            <InfoTip texto="Cada tipo de evento tiene una acción sugerida y un área responsable. Solo aparecen las noticias que el analista ya validó." />
          </h2>
          {!permisos.puedeAprobarDecisiones && (
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldAlert className="h-3.5 w-3.5" /> Rol {rol}: aceptar o descartar requiere el rol Gerente.
            </span>
          )}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUMNAS.map((col) => {
            const tarjetas = validadas.filter((a) => a.decision === col.decision);
            return (
              <div key={col.decision} className="flex flex-col gap-2.5 rounded-2xl bg-slate-200/60 p-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-semibold text-slate-700">{col.titulo}</h3>
                  <span className="rounded-full bg-white px-2 text-xs font-semibold text-slate-700">{tarjetas.length}</span>
                </div>
                <div className="flex max-h-[560px] flex-col gap-2.5 overflow-y-auto">
                  {tarjetas.length === 0 && <p className="px-1 py-4 text-center text-xs text-slate-500">Nada aquí.</p>}
                  {tarjetas.map((alerta) => {
                    const regla = reglasNoticias[alerta.tipo_evento];
                    const efecto = EFECTOS_PRECIO[alerta.efecto_precio];
                    const ocupado = procesandoId === alerta.id;
                    return (
                      <article key={alerta.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="truncate">{nombreDriver(alerta.factor)} · {nombreTipoEvento(alerta.tipo_evento)}</span>
                          {alerta.puntaje && <span className="ml-auto shrink-0"><NivelBadge nivel={alerta.nivel} puntaje={alerta.puntaje} size="sm" /></span>}
                        </div>
                        <p className="mt-1.5 text-sm font-medium leading-snug text-tinta">{alerta.titulo}</p>
                        <div className="mt-2 rounded-lg bg-fondo p-2.5 text-xs">
                          <p className="flex items-start gap-1.5 font-semibold text-tinta">
                            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                            {regla?.accion || 'Sin acción configurada para este tipo de evento.'}
                          </p>
                          <p className="mt-1 text-slate-600">Responsable: <strong>{regla?.area_responsable || 'Sin asignar'}</strong></p>
                          {alerta.recomendacion_texto && <p className="mt-1 text-slate-700">{alerta.recomendacion_texto}</p>}
                        </div>
                        <p className="mt-2 text-[11px] text-slate-500">
                          {efecto ? `${efecto.etiqueta} · ` : ''}{alerta.fuente} · {formatearFechaPublicacion(alerta.fecha_publicacion)}
                        </p>
                        {permisos.puedeAprobarDecisiones && (
                          <div className="mt-2.5 flex gap-2">
                            {alerta.decision === 'pendiente' ? (
                              <>
                                <button type="button" onClick={() => cambiarDecision(alerta.id, 'descartada')} disabled={ocupado}
                                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">
                                  <XCircle className="h-3.5 w-3.5" /> Descartar
                                </button>
                                <button type="button" onClick={() => cambiarDecision(alerta.id, 'aceptada')} disabled={ocupado}
                                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg bg-marca-600 text-xs font-semibold text-white hover:bg-marca-700 disabled:opacity-40">
                                  <Check className="h-3.5 w-3.5" /> Aceptar
                                </button>
                              </>
                            ) : (
                              <button type="button" onClick={() => cambiarDecision(alerta.id, 'pendiente')} disabled={ocupado}
                                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2 text-xs text-slate-500 hover:text-tinta disabled:opacity-30">
                                <RotateCcw className="h-3.5 w-3.5" /> Reabrir
                              </button>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
