// ==============================================================================
// AgroDecisions · Compra de cacao para Coagropacífico (portada)
// ==============================================================================
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckSquare,
  Compass,
  Globe2,
  LayoutDashboard,
  RefreshCw,
  SlidersHorizontal
} from 'lucide-react';
import Globo from '../components/Globo';
import { Marca } from '../components/AuthMarco';

const LUGARES = [
  { clave: 'ci', nombre: 'Costa de Marfil', lat: 7.54, lng: -5.55, color: '#D94A2B', pulsa: true, cantidad: 1, etiqueta: 'sequía en la cosecha', efecto: '#D94A2B', texto: 'Sequía en Costa de Marfil → menos oferta → la bolsa sube → tu kilo se encarece.' },
  { clave: 'ny', nombre: 'Nueva York', lat: 40.71, lng: -74.01, color: '#E0A21A', pulsa: false, cantidad: 1, etiqueta: 'bolsa de cacao', efecto: '#1F9D74', texto: 'Fondos venden en Nueva York → la bolsa baja → ventana para comprar más barato.' },
  { clave: 'br', nombre: 'Bruselas', lat: 50.85, lng: 4.35, color: '#E0A21A', pulsa: false, cantidad: 1, etiqueta: 'ley EUDR', efecto: '#E0A21A', texto: 'La UE fija la EUDR → compradores piden trazabilidad → hay que georreferenciar fincas.' },
  { clave: 'gh', nombre: 'Ghana', lat: 7.95, lng: -1.02, color: '#D94A2B', pulsa: true, cantidad: 1, etiqueta: 'pagos atrasados', efecto: '#D94A2B', texto: 'Ghana atrasa pagos → llega menos grano a puerto → presión al alza en la bolsa.' }
];

const PASOS = [
  { n: '1', titulo: 'Lee el mundo', texto: 'Cada 6 horas n8n trae noticias del cacao y Gemini las clasifica por driver, nivel y efecto en el precio.' },
  { n: '2', titulo: 'Lo pasa a pesos', texto: 'Con la bolsa, la TRM y tus calidades calcula el precio por kilo, el capital que hace falta y cuánto cubre la caja.' },
  { n: '3', titulo: 'Recomienda cuándo comprar', texto: 'Cruza el precio frente a sus últimos 90 días con la caja y aplica reglas que la cooperativa puede ajustar.' }
];

const MODULOS = [
  { icono: LayoutDashboard, titulo: 'Panel de compra', texto: 'Veredicto del día, caja frente a capital y alertas.' },
  { icono: Globe2, titulo: 'Noticias', texto: 'El globo muestra dónde pasa cada hecho y cómo llega a Tumaco.' },
  { icono: Compass, titulo: 'Drivers', texto: 'Seis fuerzas que mueven el precio, con su equivalente PESTEL.' },
  { icono: CheckSquare, titulo: 'Recomendador', texto: 'Reglas de precio × caja y decisiones sobre las noticias.' },
  { icono: SlidersHorizontal, titulo: 'Simulador', texto: '¿Y si la bolsa o el dólar suben 10 %? El capital al instante.' },
  { icono: RefreshCw, titulo: 'Actualizaciones', texto: 'Caja, plan de compras, precio diario y estado de n8n.' }
];

const ROLES = [
  { rol: 'Consultor', puede: 'Consulta precios, alertas y resultados.' },
  { rol: 'Analista', puede: 'Califica noticias y edita parámetros, caja y plan.' },
  { rol: 'Gerente', puede: 'Decide sobre las alertas, ajusta reglas y ejecuta flujos.' }
];

export default function Landing() {
  const [indice, setIndice] = useState(0);
  const lugar = LUGARES[indice];

  useEffect(() => {
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducido) return undefined;
    const id = window.setInterval(() => setIndice((i) => (i + 1) % LUGARES.length), 5000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="min-h-screen bg-fondo text-tinta">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5">
          <Marca />
          <nav aria-label="Secciones" className="ml-6 hidden gap-6 text-sm text-slate-600 md:flex">
            <a href="#como" className="hover:text-tinta">Cómo funciona</a>
            <a href="#modulos" className="hover:text-tinta">Módulos</a>
            <a href="#roles" className="hover:text-tinta">Roles</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/registro" className="hidden min-h-[40px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:inline-flex">Solicitar acceso</Link>
            <Link to="/login" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-marca-600 px-4 text-sm font-semibold text-white hover:bg-marca-700">
              Entrar <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Portada */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-sm font-semibold text-marca-700">Coagropacífico · Tumaco, Nariño</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
              De la bolsa de Nueva York al kilo en Tumaco.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-slate-600">
              Cuánto capital necesita la cooperativa para comprar cacao al precio de hoy, y si conviene comprar ahora. Reglas claras, no pronósticos.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login" className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-marca-600 px-6 font-semibold text-white hover:bg-marca-700">
                Entrar al panel <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#como" className="inline-flex min-h-[48px] items-center rounded-xl border border-slate-300 bg-white px-6 font-semibold text-slate-700 hover:bg-slate-50">
                Cómo funciona
              </a>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[420px]">
            <Globo
              lugares={LUGARES}
              seleccionado={lugar.clave}
              onSeleccionar={(clave) => setIndice(LUGARES.findIndex((l) => l.clave === clave))}
              arcoColor={lugar.efecto}
            />
            <p className="mt-3 min-h-[44px] rounded-xl bg-white px-4 py-3 text-center text-sm text-slate-700 ring-1 ring-slate-200" aria-live="polite">
              <strong className="text-tinta">{lugar.nombre}:</strong> {lugar.texto}
            </p>
            <p className="mt-2 text-center text-xs text-slate-500">Ejemplos ilustrativos · toca un punto</p>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como" className="scroll-mt-20 border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="font-display text-3xl font-bold tracking-tight">Cómo funciona</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-3">
              {PASOS.map((paso) => (
                <li key={paso.n} className="rounded-2xl bg-fondo p-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-marca-600 font-display font-bold text-white">{paso.n}</span>
                  <h3 className="mt-4 font-display text-xl font-semibold">{paso.titulo}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{paso.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Módulos */}
        <section id="modulos" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
          <h2 className="font-display text-3xl font-bold tracking-tight">Seis módulos, una pregunta</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULOS.map(({ icono: Icono, titulo, texto }) => (
              <article key={titulo} className="rounded-2xl border border-slate-200 bg-white p-5">
                <Icono className="h-6 w-6 text-marca-600" aria-hidden="true" />
                <h3 className="mt-3 font-display text-lg font-semibold">{titulo}</h3>
                <p className="mt-1 text-sm text-slate-600">{texto}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Roles */}
        <section id="roles" className="scroll-mt-20 bg-marca-800 text-white">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 lg:grid-cols-[1fr_2fr] lg:items-center">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight">Cada quien ve lo que le toca</h2>
              <p className="mt-3 text-marca-100">Los datos de la cooperativa se aíslan en Supabase y cada rol tiene sus permisos.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {ROLES.map((r) => (
                <div key={r.rol} className="rounded-2xl bg-white/10 p-5">
                  <p className="font-display text-lg font-semibold">{r.rol}</p>
                  <p className="mt-1 text-sm text-marca-100">{r.puede}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-slate-500">
          <span>AgroDecisions © 2026 · Compra de cacao para Coagropacífico</span>
          <Link to="/login" className="font-semibold text-marca-700 hover:text-marca-800">Entrar</Link>
        </div>
      </footer>
    </div>
  );
}
