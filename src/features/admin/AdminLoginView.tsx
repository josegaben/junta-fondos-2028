import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Moon, Sun } from '@phosphor-icons/react';
import { JuntaGlassCube, JuntaLogo } from '../../components/JuntaLogo';
import { useTheme } from '../../components/ThemeContext';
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
  const { theme, toggleTheme } = useTheme();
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
    <div className="min-h-dvh flex flex-col sr-hero-backdrop text-[var(--sr-ink)]">
      <header
        className="h-14 border-b border-[var(--sr-border)] backdrop-blur-md px-4 sm:px-8 flex items-center justify-between"
        style={{ backgroundColor: 'var(--sr-bg-header)' }}
      >
        <JuntaLogo subtitle="Estudio Admin · DGFE" />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] text-[var(--sr-ink-secondary)] hover:text-[var(--sr-ink)] hover:bg-[var(--sr-btn-sec-bg-hover)] transition"
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button type="button" onClick={onBackToConsultation} className="sr-btn-secondary py-1.5 text-xs">
            <ArrowLeft size={14} />
            Consulta
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md space-y-6">
          <div className="flex flex-col items-center text-center space-y-4">
            <JuntaGlassCube size={64} />
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono-code uppercase tracking-[0.08em] text-[var(--ja-accent)]">
                Estudio No-Code · DGFE
              </div>
              <h1 className="font-display font-semibold text-3xl tracking-[-0.045em] text-[var(--sr-ink)]">
                Acceso Admin
              </h1>
              <p className="text-sm text-[var(--sr-ink-secondary)]">
                Edite preguntas, catálogos, seguimiento y exporte el Dataset consolidado.
              </p>
            </div>
          </div>

          <div className="sr-card p-6 sm:p-7 space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                  Correo electrónico (opcional con clave maestra)
                </label>
                <input
                  type="email"
                  className="sr-input"
                  placeholder="jaime@pwc.com o tecnico.dgfe@juntadeandalucia.es"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                  Clave de acceso <span className="text-[var(--ja-accent)]">*</span>
                </label>
                <input
                  type="password"
                  className="sr-input"
                  placeholder="Clave personal o clave maestra DGFE"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {error && (
                <p className="text-xs rounded-[8px] px-3 py-2 sr-badge-red">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="sr-btn-primary-lg w-full justify-between"
              >
                <span>{loading ? 'Verificando...' : 'Entrar al Estudio'}</span>
                <ArrowRight size={17} weight="bold" />
              </button>
            </form>

            <p className="text-xs text-[var(--sr-ink-muted)] leading-relaxed border-t border-[var(--sr-border)] pt-4">
              Desde <strong className="text-[var(--sr-ink-secondary)]">Equipo Admin</strong> puede crear cuentas nominales para Jaime o el personal de la DGFE sin tocar código.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
