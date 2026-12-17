import React, { useState } from 'react';
import { ArrowLeft, Key, LockKeyOpen } from '@phosphor-icons/react';
import { JuntaLogo } from '../../components/JuntaLogo';
import type { AdminUserPublic } from '../../types/schema';
import { loginAdmin } from '../../utils/apiClient';

interface AdminLoginViewProps {
  onBackToConsultation: () => void;
  onSuccess: (payload: {
    user: { email: string; name: string; role: string };
    admins: AdminUserPublic[];
  }) => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  onBackToConsultation,
  onSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!password.trim()) {
      setError('Introduzca la clave de acceso de administrador.');
      return;
    }
    try {
      setLoading(true);
      const res = await loginAdmin(email, password);
      if (res.authenticated && res.user) {
        onSuccess({ user: res.user, admins: res.admins });
      } else {
        setError('No se pudo iniciar sesión.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Credenciales incorrectas.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--ja-bg)] flex flex-col">
      <header className="bg-white border-b border-[var(--ja-border)] px-4 sm:px-6 py-3 flex items-center justify-between">
        <JuntaLogo subtitle="Estudio de Administración · DGFE" />
        <button
          type="button"
          onClick={onBackToConsultation}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ja-border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--ja-bg)]"
        >
          <ArrowLeft size={14} />
          Volver a la consulta
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="ja-card max-w-md w-full p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-[var(--ja-green-100)] text-[var(--ja-green-900)] flex items-center justify-center">
              <Key size={22} weight="duotone" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-[var(--ja-ink)]">
                Acceso al Estudio Admin
              </h1>
              <p className="text-xs text-[var(--ja-muted)]">
                Edición visual de preguntas, catálogos, seguimiento y descarga del Dataset DGFE.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                Correo electrónico (opcional si usa clave maestra)
              </label>
              <input
                type="email"
                className="w-full rounded-xl border border-[var(--ja-border)] px-3.5 py-2.5 text-sm"
                placeholder="jaime.berasategui@... o tecnico.dgfe@juntadeandalucia.es"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                Clave de acceso <span className="text-[var(--ja-red-700)]">*</span>
              </label>
              <input
                type="password"
                className="w-full rounded-xl border border-[var(--ja-border)] px-3.5 py-2.5 text-sm"
                placeholder="Clave personal o clave maestra DGFE"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-[var(--ja-red-700)] bg-[var(--ja-red-50)] border border-[#f6c8c8] rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--ja-green-700)] hover:bg-[var(--ja-green-900)] text-white font-semibold py-2.5 text-sm transition"
            >
              <LockKeyOpen size={17} weight="bold" />
              {loading ? 'Verificando...' : 'Entrar al Estudio Admin'}
            </button>
          </form>

          <div className="rounded-xl bg-[var(--ja-surface-alt)] border border-[var(--ja-border)] p-3.5 text-xs text-[var(--ja-muted)] leading-relaxed">
            Cualquier administrador autorizado puede crear usuarios individuales para Jaime o el equipo de la DGFE desde
            la pestaña <strong>Equipo Admin</strong> sin necesidad de tocar código.
          </div>
        </div>
      </main>
    </div>
  );
};
