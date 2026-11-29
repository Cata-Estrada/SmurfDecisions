// ==============================================================================
// AgroDecisions · Marco del panel de Coagropacífico (tema claro)
// Todos los hooks van ANTES de cualquier return condicional.
// Guard de autenticación: redirige a /login si no hay sesión.
// ==============================================================================
import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Globe2,
  Compass,
  CheckSquare,
  SlidersHorizontal,
  RefreshCw,
  Menu,
  X,
  LogOut,
  Database,
  Loader2,
  Sprout,
  HelpCircle
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { getConexionStatus } from '../lib/dataService';
import { useAuth } from '../lib/authContext';
import BarraCotizaciones from './BarraCotizaciones';

const NAV_ITEMS = [
  { path: '/dashboard',                 label: 'Panel de compra',    icon: LayoutDashboard, end: true },
  { path: '/dashboard/noticias',        label: 'Noticias',           icon: Globe2 },
  { path: '/dashboard/drivers',         label: 'Drivers',            icon: Compass },
  { path: '/dashboard/recomendador',    label: 'Recomendador',       icon: CheckSquare },
  { path: '/dashboard/simulador',       label: 'Simulador',          icon: SlidersHorizontal },
  { path: '/dashboard/actualizaciones', label: 'Actualizaciones',    icon: RefreshCw },
  { path: '/dashboard/ayuda',           label: 'Ayuda',              icon: HelpCircle },
];

const ROL_ETIQUETA = { gerente: 'Gerente', analista: 'Analista', consultor: 'Consultor' };

function EstadoBase({ status }) {
  if (status?.tieneFilas) return <span className="font-semibold text-emerald-700">Conectada</span>;
  if (status?.error) return <span className="font-semibold text-rose-700">Error</span>;
  if (isSupabaseConfigured) return <span className="font-semibold text-amber-700">Sin datos</span>;
  return <span className="font-semibold text-rose-700">No configurada</span>;
}

export default function Layout() {
  const { user, empresa, empresaId, rol, logout, estaAutenticado, loading } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  useEffect(() => {
    let alive = true;
    getConexionStatus(empresaId)
      .then((res) => { if (alive) setStatus(res); })
      .catch((error) => { if (alive) setStatus({ error: error.message }); });
    return () => { alive = false; };
  }, [empresaId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-fondo">
        <Loader2 className="h-8 w-8 animate-spin text-marca-600" />
      </div>
    );
  }

  if (!estaAutenticado) {
    return <Navigate to="/login" replace />;
  }

  async function handleLogout() {
    setLogoutLoading(true);
    setLogoutError('');
    try {
      const result = await logout();
      if (result.error) {
        setLogoutError(result.error.message);
        return;
      }
      navigate('/', { replace: true });
    } catch (error) {
      setLogoutError(error.message || 'No se pudo cerrar la sesión.');
    } finally {
      setLogoutLoading(false);
    }
  }

  const inicial = user?.nombre ? user.nombre.charAt(0).toUpperCase() : 'U';

  return (
    <div className="dashboard-shell bg-fondo">
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-tinta/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside
        className={`
          dashboard-sidebar fixed inset-y-0 left-0 z-40 w-60 border-r border-slate-200 bg-white print:hidden
          transform transition-transform duration-300 ease-in-out
          lg:relative lg:z-auto lg:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <Sprout className="h-6 w-6 text-marca-600" aria-hidden="true" />
            <div>
              <p className="font-display text-base font-bold leading-none tracking-tight text-tinta">AgroDecisions</p>
              <p className="mt-1 text-[11px] leading-none text-slate-500">{empresa}</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1 text-slate-500 hover:text-tinta lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Módulos">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    isActive
                      ? 'bg-marca-50 font-semibold text-marca-700'
                      : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-tinta'
                  }`
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="shrink-0 space-y-3 border-t border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-slate-500">
              <Database className="h-3.5 w-3.5" />
              Base de datos
            </span>
            <EstadoBase status={status} />
          </div>
          {logoutError && <p role="alert" className="text-xs text-rose-700">{logoutError}</p>}
          <button
            id="btn-cerrar-sesion"
            onClick={handleLogout}
            disabled={logoutLoading}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
          >
            {logoutLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            {logoutLoading ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
        </div>
      </aside>

      <div className="dashboard-content min-w-0">
        <header className="flex h-16 shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 print:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="-ml-1 p-1 text-slate-500 hover:text-tinta lg:hidden"
            aria-label="Abrir menú"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <BarraCotizaciones />
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 sm:inline">
              {ROL_ETIQUETA[rol] || rol}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-marca-600 text-sm font-semibold text-white" title={user?.nombre || 'Usuario'}>
              {inicial}
            </div>
          </div>
        </header>

        <main className="dashboard-main">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
