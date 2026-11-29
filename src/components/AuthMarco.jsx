// Marco claro compartido por Iniciar sesión y Solicitar acceso:
// formulario a la derecha y, en pantallas anchas, el globo con la ruta del cacao.
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Globe2, ShieldCheck, Sprout, Users } from 'lucide-react';
import Globo from './Globo';

const LUGARES_DEMO = [
  { clave: 'ci', nombre: 'Costa de Marfil', lat: 7.54, lng: -5.55, color: '#D94A2B', pulsa: true, cantidad: 1, etiqueta: 'oferta africana' },
  { clave: 'gh', nombre: 'Ghana', lat: 7.95, lng: -1.02, color: '#E0A21A', pulsa: false, cantidad: 1, etiqueta: 'oferta africana' },
  { clave: 'ny', nombre: 'Nueva York', lat: 40.71, lng: -74.01, color: '#E0A21A', pulsa: false, cantidad: 1, etiqueta: 'bolsa' },
  { clave: 'ldn', nombre: 'Londres', lat: 51.51, lng: -0.13, color: '#1F9D74', pulsa: false, cantidad: 1, etiqueta: 'bolsa' }
];

export function Marca({ claro = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <Sprout className={`h-6 w-6 ${claro ? 'text-marca-100' : 'text-marca-600'}`} aria-hidden="true" />
      <span className={`font-display text-lg font-bold tracking-tight ${claro ? 'text-white' : 'text-tinta'}`}>AgroDecisions</span>
    </Link>
  );
}

export function CampoAuth({ id, etiqueta, icono: Icono, tipo = 'text', conVer = false, estado = null, ...props }) {
  const [ver, setVer] = useState(false);
  const borde = estado === 'error' ? 'border-rose-400 focus:ring-rose-200' : estado === 'ok' ? 'border-emerald-500 focus:ring-emerald-100' : 'border-slate-300 focus:border-marca-600 focus:ring-marca-100';
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{etiqueta}</label>
      <div className="relative">
        <Icono className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          id={id}
          type={conVer && ver ? 'text' : tipo}
          className={`min-h-[46px] w-full rounded-xl border bg-white pl-10 ${conVer ? 'pr-12' : 'pr-4'} text-sm text-tinta placeholder-slate-400 focus:outline-none focus:ring-4 ${borde}`}
          {...props}
        />
        {conVer && (
          <button
            type="button"
            onClick={() => setVer(!ver)}
            aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:text-tinta"
          >
            {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AuthMarco({ enlaceTexto, enlaceAccion, enlaceA, children }) {
  return (
    <div className="flex min-h-screen bg-fondo">
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-marca-800 p-10 text-white lg:flex">
        <Marca claro />
        <div className="mx-auto w-full max-w-[340px]">
          <Globo lugares={LUGARES_DEMO} seleccionado="ci" onSeleccionar={() => {}} arcoColor="#E0A21A" />
        </div>
        <div className="space-y-5">
          <h2 className="font-display text-3xl font-bold leading-tight">De la bolsa de Nueva York al kilo en Tumaco.</h2>
          <ul className="space-y-2.5 text-sm text-marca-100">
            <li className="flex items-center gap-2.5"><Globe2 className="h-4 w-4 shrink-0" />Noticias del mundo ubicadas en el mapa</li>
            <li className="flex items-center gap-2.5"><ShieldCheck className="h-4 w-4 shrink-0" />Datos aislados por empresa en Supabase</li>
            <li className="flex items-center gap-2.5"><Users className="h-4 w-4 shrink-0" />Roles de Consultor, Analista y Gerente</li>
          </ul>
        </div>
      </aside>

      <main className="flex flex-1 flex-col">
        <div className="flex h-16 items-center justify-between px-5 sm:px-8">
          <div className="lg:hidden"><Marca /></div>
          <p className="ml-auto text-sm text-slate-500">
            {enlaceTexto}{' '}
            <Link to={enlaceA} className="font-semibold text-marca-700 hover:text-marca-800">{enlaceAccion}</Link>
          </p>
        </div>
        <div className="flex flex-1 items-start justify-center px-5 py-8 sm:items-center sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
