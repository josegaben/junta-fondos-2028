import React, { useState } from 'react';
import { Eye, EyeSlash, LockKey, LockKeyOpen } from '@phosphor-icons/react';
import { JuntaLogo } from './JuntaLogo';
import { unlockSiteAccess } from '../utils/apiClient';

interface SiteAccessGateProps {
  onUnlocked: () => void | Promise<void>;
}

export const SiteAccessGate: React.FC<SiteAccessGateProps> = ({ onUnlocked }) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!password.trim()) {
      setError('Introduzca la clave de acceso facilitada.');
      return;
    }

    try {
      setLoading(true);
      const res = await unlockSiteAccess(password);
      if (res.siteAccessGranted) {
        await onUnlocked();
      } else {
        setError('No se pudo validar la clave de acceso.');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Clave de acceso incorrecta. Verifique la contraseña facilitada.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--ja-bg)] text-[var(--ja-ink)]">
      <div className="h-[3px] w-full bg-[var(--ja-green-700)]" />
      <header className="h-16 bg-white border-b border-[var(--ja-border)] px-4 sm:px-6 flex items-center justify-between">
        <JuntaLogo subtitle="Entorno privado de revisión · DGFE" />
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="ja-panel max-w-md w-full p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="h-10 w-10 rounded-[8px] bg-[var(--ja-green-100)] text-[var(--ja-green-900)] flex items-center justify-center shrink-0">
              <LockKey size={20} weight="duotone" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-[var(--ja-ink)]">
                Acceso privado de revisión
              </h1>
              <p className="text-[13.5px] text-[var(--ja-secondary)] mt-0.5 leading-snug">
                Este enlace corresponde a un entorno privado de pruebas. Introduzca la clave
                facilitada para acceder a la consulta.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label
                htmlFor="site-access-password"
                className="block text-[13.5px] font-semibold text-[var(--ja-ink)]"
              >
                Clave de acceso <span className="text-[var(--ja-red-ink)]">*</span>
              </label>
              <div className="relative">
                <input
                  id="site-access-password"
                  type={showPassword ? 'text' : 'password'}
                  className="ja-input pr-10"
                  placeholder="Introduzca la clave del enlace"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-[var(--ja-muted)] hover:text-[var(--ja-ink)] transition-colors"
                  aria-label={showPassword ? 'Ocultar clave' : 'Mostrar clave'}
                >
                  {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-[13px] font-medium rounded-[6px] px-3 py-2 ja-badge-red">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="ja-btn-primary w-full">
              <LockKeyOpen size={17} weight="bold" />
              {loading ? 'Verificando…' : 'Acceder'}
            </button>
          </form>

          <p className="text-xs text-[var(--ja-muted)] leading-relaxed border-t border-[var(--ja-border)] pt-4">
            Este entorno es visible únicamente mediante enlace directo y está bloqueado frente a
            buscadores externos.
          </p>
        </div>
      </main>
    </div>
  );
};
