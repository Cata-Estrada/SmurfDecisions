// ==============================================================================
// Ayuda · guía de módulos, campos y conceptos
// Los textos de los campos salen de src/lib/ayudaCampos.js, los mismos de los
// íconos ⓘ. "Descargar manual" imprime esta página (Guardar como PDF).
// ==============================================================================
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Printer, Search } from 'lucide-react';
import { AYUDA_CAMPOS } from '../lib/ayudaCampos';
import { useAuth } from '../lib/authContext';

const PRIMEROS_PASOS = [
  ['Gerente o Analista', 'En Simulador, completa la TRM, el margen, el colchón y las calidades (diferencial, volumen y acopio).', '/dashboard/simulador'],
  ['Gerente o Analista', 'En Actualizaciones, registra la caja disponible de hoy y el plan de compras.', '/dashboard/actualizaciones'],
  ['Analista', 'En Noticias, revisa las noticias nuevas: ajusta probabilidad e impacto y valídalas o descártalas.', '/dashboard/noticias'],
  ['Gerente', 'En Recomendador, acepta o descarta las acciones sugeridas para las noticias validadas.', '/dashboard/recomendador'],
  ['Todos', 'En Panel de compra, lee el veredicto del día.', '/dashboard']
];

const MODULOS = [
  {
    id: 'panel', titulo: 'Panel de compra', ruta: '/dashboard',
    para: 'Responder en un vistazo cuánto capital hace falta hoy y si conviene comprar.',
    partes: [
      ['Velocímetro', 'La aguja cae en la zona del semáforo de la regla vigente: Favorable (verde), Con cautela (amarillo) o Alerta (rojo).'],
      ['Tanque de caja', 'La línea punteada es el capital requerido; el relleno, la caja. Si no llega a la línea, falta caja.'],
      ['Hoy en tres frases', 'Movimiento de la bolsa, cobertura de caja y recomendación del día.'],
      ['Tabla por calidad', 'Precio de compra por kilo, rango esperado, margen y cuántos kilos alcanza a pagar la caja.']
    ]
  },
  {
    id: 'noticias', titulo: 'Noticias', ruta: '/dashboard/noticias',
    para: 'Ver qué pasa en el mundo que puede mover el precio y calificarlo.',
    partes: [
      ['Globo', 'Cada punto es un lugar con noticias; el color es su nivel de riesgo. El arco muestra cómo llega a Tumaco: rojo si el precio sube, verde si baja.'],
      ['Cómo te llega', 'Lectura rápida: driver → efecto en la bolsa → efecto en tu kilo.'],
      ['Calificación', 'Probabilidad e impacto de 1 a 5; su producto es el puntaje (1 a 25). Alto desde 15, medio de 8 a 14, bajo hasta 7.'],
      ['Validar / Descartar', 'Solo las noticias validadas cuentan en Drivers y en el Recomendador.']
    ]
  },
  {
    id: 'drivers', titulo: 'Drivers', ruta: '/dashboard/drivers',
    para: 'Saber qué fuerza está empujando el precio.',
    partes: [
      ['Radar', 'Cada eje llega hasta el puntaje más alto de las noticias validadas de ese driver.'],
      ['Matriz', 'Probabilidad × impacto; las burbujas cuentan noticias. Toca una casilla para filtrar la lista.'],
      ['Presión', 'Compara cuántas noticias suben o bajan el precio.']
    ]
  },
  {
    id: 'recomendador', titulo: 'Recomendador', ruta: '/dashboard/recomendador',
    para: 'Decidir el momento de compra con reglas que la cooperativa valida.',
    partes: [
      ['Matriz precio × caja', 'Nueve casillas con la regla de cada combinación; HOY marca la situación actual. Solo el Gerente las edita.'],
      ['Ventana por calidad', 'La recomendación aplicada a cada calidad; pasa a rojo si el precio queda bajo el costo de producción.'],
      ['Decisiones', 'Tablero de acciones sobre las noticias validadas: por decidir, aceptadas y descartadas.']
    ]
  },
  {
    id: 'simulador', titulo: 'Simulador', ruta: '/dashboard/simulador',
    para: 'Calcular el capital y probar escenarios; aquí se editan los parámetros.',
    partes: [
      ['Curva de capital', 'Capital según el precio de bolsa. Verde: la caja alcanza. Amarillo: rango normal del precio.'],
      ['¿Y si…?', 'Mueve la bolsa, el dólar o el volumen; los escenarios no se guardan.']
    ],
    campos: ['trm_cop', 'margen_pct', 'caja_disponible_cop', 'colchon_pct', 'nombre', 'diferencial_usd_t', 'volumen_kg', 'acopio_pct', 'costo_produccion_cop_kg', 'ventana_percentil_dias', 'dias_variacion', 'umbral_variacion_pct', 'cobertura_ajustada_pct', 'cobertura_holgada_pct']
  },
  {
    id: 'actualizaciones', titulo: 'Actualizaciones', ruta: '/dashboard/actualizaciones',
    para: 'Cargar la caja, el plan y el precio diario, y vigilar los flujos de n8n.',
    partes: [
      ['Caja disponible', 'Cada registro guarda el saldo de una fecha; los cálculos usan el más reciente.'],
      ['Precio diario', 'Cierre manual de Nueva York (US$/t) si hace falta completar un día.'],
      ['Plan de compras', 'Tramos por calidad con fecha objetivo y kilos.'],
      ['Ejecutar flujos', 'Pide a n8n traer noticias y precios ahora. Solo el Gerente.']
    ]
  }
];

const GLOSARIO = [
  ['Bolsa', 'Precio del futuro de cacao ICE en Nueva York (CC=F), en dólares por tonelada. Es la referencia; Londres es una segunda lectura.'],
  ['P25 y P75', 'Percentiles del precio en la ventana (90 días por defecto). Bajo el P25 el precio es bajo; sobre el P75, alto; entre ambos, medio.'],
  ['Capital requerido', 'Σ volumen × precio de compra × (1 + acopio) × (1 + colchón).'],
  ['Cobertura', 'Caja ÷ capital requerido. Menos de 100 %: déficit; de 100 a 120 %: ajustada; más de 120 %: holgada.'],
  ['Brecha', 'Capital requerido menos caja. Positiva: falta caja; negativa: sobra.'],
  ['Bolsa máxima', 'Precio de bolsa más alto que la caja puede pagar con el volumen planeado.'],
  ['Precio de equilibrio', 'Alerta cuando el precio de compra de una calidad queda bajo su costo de producción: el productor trabajaría a pérdida.'],
  ['Driver', 'Fuerza que mueve el precio: precio internacional, oferta africana, clima, demanda, regulación y mercado, entorno local.']
];

const ROLES = [
  ['Consultor', 'Consulta todo; no edita.'],
  ['Analista', 'Califica y valida noticias; edita parámetros, calidades, caja, plan y precio diario.'],
  ['Gerente', 'Todo lo del analista, más decidir sobre las alertas, editar reglas y ejecutar flujos.']
];

function coincide(texto, q) {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q);
}

export default function Ayuda() {
  const { rol } = useAuth();
  const [busqueda, setBusqueda] = useState('');
  const q = busqueda.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const modulos = useMemo(() => MODULOS.map((m) => {
    if (!q) return m;
    const partes = m.partes.filter(([a, b]) => coincide(`${a} ${b}`, q));
    const campos = (m.campos || []).filter((c) => coincide(`${AYUDA_CAMPOS[c].etiqueta} ${AYUDA_CAMPOS[c].texto}`, q));
    const enTitulo = coincide(`${m.titulo} ${m.para}`, q);
    if (enTitulo) return m;
    return partes.length || campos.length ? { ...m, partes, campos } : null;
  }).filter(Boolean), [q]);
  const glosario = GLOSARIO.filter(([a, b]) => !q || coincide(`${a} ${b}`, q));

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-tinta">Ayuda</h1>
          <p className="mt-1 text-sm text-slate-500">Qué hace cada módulo y qué poner en cada campo.</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 print:hidden"
        >
          <Printer className="h-4 w-4" /> Descargar manual (PDF)
        </button>
      </header>

      <div className="relative print:hidden">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          aria-label="Buscar en la ayuda"
          placeholder="Buscar: caja, diferencial, cobertura, validar…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm"
        />
      </div>

      {!q && (
        <section aria-label="Primeros pasos" className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-lg font-semibold text-tinta">Primeros pasos</h2>
          <ol className="mt-3 space-y-2.5">
            {PRIMEROS_PASOS.map(([quien, que, ruta], i) => (
              <li key={que} className="flex items-start gap-3 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-marca-600 text-xs font-bold text-white">{i + 1}</span>
                <span className="flex-1 text-slate-700">
                  <strong className="text-tinta">{quien}:</strong> {que}{' '}
                  <Link to={ruta} className="inline-flex items-center gap-0.5 font-semibold text-marca-700 hover:text-marca-800 print:hidden">
                    Ir <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-slate-500">Tu rol actual: <strong className="capitalize">{rol}</strong>.</p>
        </section>
      )}

      {modulos.map((m) => (
        <section key={m.id} aria-label={m.titulo} className="break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-tinta">{m.titulo}</h2>
            <Link to={m.ruta} className="text-sm font-semibold text-marca-700 hover:text-marca-800 print:hidden">Abrir</Link>
          </div>
          <p className="mt-1 text-sm text-slate-600">{m.para}</p>
          {m.partes.length > 0 && (
            <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {m.partes.map(([parte, texto]) => (
                <div key={parte} className="text-sm">
                  <dt className="font-semibold text-tinta">{parte}</dt>
                  <dd className="text-slate-600">{texto}</dd>
                </div>
              ))}
            </dl>
          )}
          {m.campos?.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Campo</th>
                    <th className="py-2 pr-4 font-medium">Qué poner</th>
                    <th className="py-2 font-medium">Ejemplo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 border-t border-slate-200">
                  {m.campos.map((c) => (
                    <tr key={c}>
                      <td className="py-2.5 pr-4 align-top font-medium text-tinta">{AYUDA_CAMPOS[c].etiqueta}</td>
                      <td className="py-2.5 pr-4 align-top text-slate-600">{AYUDA_CAMPOS[c].texto}</td>
                      <td className="py-2.5 align-top tabular-nums text-slate-700">{AYUDA_CAMPOS[c].ejemplo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}

      {glosario.length > 0 && (
        <section aria-label="Glosario" className="break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-lg font-semibold text-tinta">Conceptos</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {glosario.map(([termino, texto]) => (
              <div key={termino} className="text-sm">
                <dt className="font-semibold text-tinta">{termino}</dt>
                <dd className="text-slate-600">{texto}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {!q && (
        <section aria-label="Roles" className="break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-lg font-semibold text-tinta">Quién puede hacer qué</h2>
          <dl className="mt-3 grid gap-3 sm:grid-cols-3">
            {ROLES.map(([r, texto]) => (
              <div key={r} className={`rounded-xl p-3 text-sm ${r.toLowerCase() === rol ? 'bg-marca-50 ring-1 ring-marca-200' : 'bg-fondo'}`}>
                <dt className="font-semibold text-tinta">{r}</dt>
                <dd className="text-slate-600">{texto}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {q && modulos.length === 0 && glosario.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          No encontramos “{busqueda}”. Prueba con otra palabra.
        </p>
      )}
    </div>
  );
}
