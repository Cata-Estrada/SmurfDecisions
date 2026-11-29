// ==============================================================================
// AgroDecisions · Solicitud de acceso de Coagropacífico
// ==============================================================================
import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Info
} from 'lucide-react';
import { useAuth } from '../lib/authContext';
import AuthMarco, { CampoAuth } from '../components/AuthMarco';

export default function Registro() {
  // ── Todos los hooks PRIMERO ─────────────────────────────────────────────────
  const { register, estaAutenticado, loading } = useAuth();

  const [nombre,          setNombre]          = useState('');
  const [email,           setEmail]           = useState('');
  const [password,        setPassword]        = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [cargando,        setCargando]        = useState(false);
  const [error,           setError]           = useState('');
  const [exito,           setExito]           = useState(false);

  const passwordMatch    = password && confirmPassword && password === confirmPassword;
  const passwordMismatch = confirmPassword && password !== confirmPassword;

  // ── Guards: ya autenticado o cargando ──────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-fondo">
        <Loader2 className="h-8 w-8 animate-spin text-marca-600" />
      </div>
    );
  }

  if (!loading && estaAutenticado) {
    return <Navigate to="/dashboard" replace />;
  }


  async function handleRegister(e) {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setCargando(true);
    try {
      const { error: registerError } = await register(email, password, { nombre });
      if (registerError) {
        setError(registerError.message || 'No se pudo completar el registro. Intenta nuevamente.');
      } else {
        setExito(true);
      }
    } catch (registerError) {
      setError(registerError.message || 'No se pudo completar el registro. Intenta nuevamente.');
    } finally {
      setCargando(false);
    }
  }


  if (exito) {
    return (
      <AuthMarco enlaceTexto="¿Ya tienes cuenta?" enlaceAccion="Iniciar sesión" enlaceA="/login">
        <div className="text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          </div>
          <h1 className="font-display text-2xl font-bold text-tinta">Solicitud recibida</h1>
          <p className="mt-2 text-sm text-slate-600">
            La cuenta quedó creada. Un administrador debe asignarle la cooperativa y el rol antes de habilitar el acceso.
          </p>
          <Link to="/login" className="mt-6 inline-flex font-semibold text-marca-700 hover:text-marca-800">
            Volver al inicio de sesión
          </Link>
        </div>
      </AuthMarco>
    );
  }

  return (
    <AuthMarco enlaceTexto="¿Ya tienes cuenta?" enlaceAccion="Iniciar sesión" enlaceA="/login">
      <h1 className="font-display text-3xl font-bold tracking-tight text-tinta">Solicitar acceso</h1>
      <p className="mt-1 text-sm text-slate-500">Un administrador asigna la cooperativa y el rol después de crear la cuenta.</p>

      {error && (
        <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleRegister} className="mt-6 space-y-4">
        <CampoAuth id="reg-nombre" etiqueta="Nombre completo" icono={User} required
          value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre y apellido" autoComplete="name" />
        <CampoAuth id="reg-email" etiqueta="Correo electrónico" icono={Mail} tipo="email" required
          value={email} onChange={(e) => setEmail(e.target.value)} placeholder="usuario@empresa.com" autoComplete="email" />
        <CampoAuth id="reg-password" etiqueta="Contraseña" icono={Lock} tipo="password" conVer required
          value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" autoComplete="new-password" />
        <div>
          <CampoAuth id="reg-confirm-password" etiqueta="Confirmar contraseña" icono={Lock} tipo="password" conVer required
            value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repite tu contraseña" autoComplete="new-password"
            estado={passwordMismatch ? 'error' : passwordMatch ? 'ok' : null} aria-describedby="reg-confirm-ayuda" />
          <p id="reg-confirm-ayuda" className="mt-1 min-h-[18px] text-xs" aria-live="polite">
            {passwordMismatch && <span className="text-rose-700">Las contraseñas no coinciden.</span>}
            {passwordMatch && <span className="flex items-center gap-1 text-emerald-700"><CheckCircle2 className="h-3 w-3" /> Las contraseñas coinciden.</span>}
          </p>
        </div>

        <p className="flex items-start gap-2 rounded-xl bg-white p-3 text-xs text-slate-600 ring-1 ring-slate-200">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          Crear una cuenta no da acceso a los datos hasta que el administrador asigne Coagropacífico y el rol.
        </p>

        <button
          id="btn-register"
          type="submit"
          disabled={cargando || passwordMismatch}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-marca-600 font-semibold text-white transition-colors hover:bg-marca-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {cargando ? <><Loader2 className="h-4 w-4 animate-spin" /> Registrando…</> : <>Crear cuenta <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>
    </AuthMarco>
  );
}
