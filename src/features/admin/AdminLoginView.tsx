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
    <div className="min-h-dvh flex flex-col bg-[var(--ja-bg)] text-[var(--ja-ink)]">
      <div className="h-[3px] w-full bg-[var(--ja-green-700)]" />
      <header className="h-16 bg-white border-b border-[var(--ja-border)] px-4 sm:px-6 flex items-center justify-between">
        <JuntaLogo subtitle="Administración · DGFE" />
        <button type="button" onClick={onBackToConsultation} className="ja-btn-secondary py-1.5 text-sm">
          <ArrowLeft size={15} />
          Volver a la consulta
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="ja-panel max-w-md w-full p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="h-10 w-10 rounded-[8px] bg-[var(--ja-green-100)] text-[var(--ja-green-900)] flex items-center justify-center shrink-0">
              <Key size={20} weight="duotone" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-[var(--ja-ink)]">
                Acceso Administración
              </h1>
              <p className="text-[13.5px] text-[var(--ja-secondary)] mt-0.5 leading-snug">
                Edición visual de preguntas, catálogos oficiales y descarga del Dataset consolidado DGFE.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-[13.5px] font-semibold text-[var(--ja-ink)]">
                Correo electrónico <span className="font-normal text-[var(--ja-muted)]">(opcional con clave maestra)</span>
              </label>
              <input
                type="email"
                className="ja-input"
                placeholder="nombre@juntadeandalucia.es"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[13.5px] font-semibold text-[var(--ja-ink)]">
                Clave de acceso <span className="text-[var(--ja-red-ink)]">*</span>
              </label>
              <input
                type="password"
                className="ja-input"
                placeholder="Clave personal o clave maestra DGFE"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-[13px] font-medium rounded-[6px] px-3 py-2 ja-badge-red">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="ja-btn-primary w-full"
            >
              <LockKeyOpen size={17} weight="bold" />
              {loading ? 'Verificando…' : 'Entrar al panel de administración'}
            </button>
          </form>

          <p className="text-xs text-[var(--ja-muted)] leading-relaxed border-t border-[var(--ja-border)] pt-4">
            Desde la pestaña <strong>Equipo y enlaces</strong> puede dar acceso nominal al personal técnico autorizado de la DGFE sin necesidad de tocar código.
          </p>
        </div>
      </main>
    </div>
  );
};
