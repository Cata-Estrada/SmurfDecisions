// ==============================================================================
// AgroDecisions · Inicio de sesión de Coagropacífico
// Todos los hooks declarados ANTES de cualquier return condicional
// ==============================================================================
import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../lib/authContext';
import AuthMarco, { CampoAuth } from '../components/AuthMarco';

export default function Login() {
  const { login, estaAutenticado, loading, authError } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  if (!loading && estaAutenticado) {
    return <Navigate to="/dashboard" replace />;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-fondo">
        <Loader2 className="h-8 w-8 animate-spin text-marca-600" />
      </div>
    );
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const { error: loginError } = await login(email, password);
      if (loginError) {
        let message = loginError.message || 'No se pudo iniciar sesión.';
        if (loginError.message?.toLowerCase().includes('email not confirmed')) {
          message = 'Debes confirmar tu correo antes de iniciar sesión. Revisa tu bandeja.';
        } else if (loginError.message?.toLowerCase().includes('invalid login')) {
          message = 'Correo o contraseña incorrectos.';
        }
        setError(message);
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (loginError) {
      setError(loginError.message || 'No se pudo iniciar sesión.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <AuthMarco enlaceTexto="¿Sin cuenta?" enlaceAccion="Solicitar acceso" enlaceA="/registro">
      <h1 className="font-display text-3xl font-bold tracking-tight text-tinta">Iniciar sesión</h1>
      <p className="mt-1 text-sm text-slate-500">Ingresa con tu correo de la cooperativa.</p>

      {error && (
        <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {!error && authError && (
        <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl bg-amber-50 p-3.5 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={handleLogin} className="mt-6 space-y-4">
        <CampoAuth
          id="login-email"
          etiqueta="Correo electrónico"
          icono={Mail}
          tipo="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="usuario@empresa.com"
        />
        <CampoAuth
          id="login-password"
          etiqueta="Contraseña"
          icono={Lock}
          tipo="password"
          conVer
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
        />
        <button
          id="btn-login"
          type="submit"
          disabled={cargando}
          className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-marca-600 font-semibold text-white transition-colors hover:bg-marca-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {cargando ? <><Loader2 className="h-4 w-4 animate-spin" /> Verificando…</> : <>Entrar <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>

      <p className="mt-6 text-xs text-slate-500">
        Las cuentas y los roles (Consultor, Analista y Gerente) los asigna el administrador en Supabase.
      </p>
    </AuthMarco>
  );
}
