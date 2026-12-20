import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  DownloadSimple,
  Trash,
  UploadSimple,
  UserPlus,
} from '@phosphor-icons/react';
import type {
  ActionDecision,
  AdminUserPublic,
  ConsultationResponse,
  FormConfig,
} from '../../types/schema';
import { addAdminUser, removeAdminUser } from '../../utils/apiClient';
import { DECISION_LABELS } from '../../utils/helpers';

interface AnalyticsTabProps {
  responses: ConsultationResponse[];
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ responses }) => {
  const stats = useMemo(() => {
    const allActions = responses.flatMap((r) => r.actions);
    const byDecision: Record<ActionDecision, number> = {
      eliminar: 0,
      mantener: 0,
      modificar: 0,
      nueva: 0,
    };
    const byParent = new Map<string, number>();
    for (const a of allActions) {
      byDecision[a.decision] = (byDecision[a.decision] || 0) + 1;
      const key = `[${a.fund}] ${a.parentLabel}`;
      byParent.set(key, (byParent.get(key) || 0) + 1);
    }

    const strategyCounts = new Map<string, number>();
    for (const r of responses) {
      for (const al of r.alignments) {
        for (const s of [...al.euStrategies, ...al.nationalInstruments, ...al.regionalInstruments]) {
          strategyCounts.set(s, (strategyCounts.get(s) || 0) + 1);
        }
      }
    }

    return {
      totalActions: allActions.length,
      federCount: allActions.filter((a) => a.fund === 'FEDER').length,
      fseCount: allActions.filter((a) => a.fund === 'FSE+').length,
      byDecision,
      topParents: [...byParent.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
      topStrategies: [...strategyCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10),
    };
  }, [responses]);

  const maxParent = Math.max(1, ...stats.topParents.map(([, c]) => c));
  const maxStrat = Math.max(1, ...stats.topStrategies.map(([, c]) => c));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="sr-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-sm text-[var(--sr-ink)]">
              Distribución de propuestas 2028-2034
            </h3>
            <span className="text-[11px] font-mono-code text-[var(--sr-ink-muted)] tabular-nums">
              {stats.federCount} FEDER · {stats.fseCount} FSE+
            </span>
          </div>
          <div className="space-y-3.5">
            {(['mantener', 'modificar', 'nueva', 'eliminar'] as ActionDecision[]).map((dec) => {
              const count = stats.byDecision[dec];
              const pct = stats.totalActions ? Math.round((count / stats.totalActions) * 100) : 0;
              return (
                <div key={dec} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--sr-ink-secondary)]">{DECISION_LABELS[dec]}</span>
                    <span className="font-mono-code tabular-nums text-[var(--sr-ink)]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--sr-border)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--ja-accent)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sr-card p-6 space-y-5">
          <h3 className="font-display font-semibold text-sm text-[var(--sr-ink)]">
            Objetivos Políticos / Prioridades con mayor actividad
          </h3>
          {stats.topParents.length === 0 ? (
            <p className="text-xs text-[var(--sr-ink-muted)]">Sin actuaciones registradas todavía.</p>
          ) : (
            <div className="space-y-3">
              {stats.topParents.map(([label, count]) => (
                <div key={label} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="truncate pr-2 text-[var(--sr-ink-secondary)]">{label}</span>
                    <span className="font-mono-code font-semibold tabular-nums text-[var(--sr-ink)]">{count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--sr-border)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--sr-ink)]"
                      style={{ width: `${Math.round((count / maxParent) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="sr-card p-6 space-y-4">
        <h3 className="font-display font-semibold text-sm text-[var(--sr-ink)]">
          Estrategias e instrumentos más vinculados (Bloque 2)
        </h3>
        {stats.topStrategies.length === 0 ? (
          <p className="text-xs text-[var(--sr-ink-muted)]">Sin alineaciones registradas todavía.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {stats.topStrategies.map(([name, count]) => (
              <div key={name} className="rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-3.5 space-y-2">
                <div className="flex justify-between text-xs gap-2">
                  <span className="font-medium text-[var(--sr-ink-secondary)]">{name}</span>
                  <span className="font-mono-code font-semibold text-[var(--ja-accent)] shrink-0 tabular-nums">
                    {count}
                  </span>
                </div>
                <div className="h-1 rounded-full bg-[var(--sr-border)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--ja-accent)]"
                    style={{ width: `${Math.round((count / maxStrat) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface TeamAndLinksTabProps {
  admins: AdminUserPublic[];
  onAdminsChange: (next: AdminUserPublic[]) => void;
  draftConfig: FormConfig;
  onImportConfig: (cfg: FormConfig) => void;
}

export const TeamAndLinksTab: React.FC<TeamAndLinksTabProps> = ({
  admins,
  onAdminsChange,
  draftConfig,
  onImportConfig,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Editor DGFE / Consultor');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<'public' | 'admin' | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      setSaving(true);
      const updated = await addAdminUser({ name, email, password, role });
      onAdminsChange(updated);
      setName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el administrador.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id: string) => {
    const updated = await removeAdminUser(id);
    onAdminsChange(updated);
  };

  const copyLink = async (kind: 'public' | 'admin') => {
    const target = kind === 'public' ? `${origin}/` : `${origin}/admin`;
    await navigator.clipboard.writeText(target);
    setCopiedUrl(kind);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const exportConfigJson = () => {
    const blob = new Blob([JSON.stringify(draftConfig, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `config-consulta-dgfe-v${draftConfig.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importConfigJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const txt = await file.text();
      const parsed = JSON.parse(txt) as FormConfig;
      if (parsed && parsed.block1 && parsed.fields && parsed.feder) {
        onImportConfig(parsed);
      }
    } catch {
      /* ignore invalid file */
    }
  };

  return (
    <div className="space-y-6">
      <div className="sr-card p-6 space-y-4">
        <h3 className="font-display font-semibold text-sm text-[var(--sr-ink)]">
          Enlaces de acceso directo
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
                Consulta pública
              </div>
              <div className="font-mono-code text-xs text-[var(--sr-ink-secondary)] truncate mt-0.5">
                {origin}/
              </div>
            </div>
            <button type="button" onClick={() => void copyLink('public')} className="sr-btn-secondary py-1.5 text-xs shrink-0">
              {copiedUrl === 'public' ? <Check size={13} /> : <Copy size={13} />}
              {copiedUrl === 'public' ? 'Copiado' : 'Copiar'}
            </button>
          </div>
          <div className="rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
                Estudio Admin (Jaime / DGFE)
              </div>
              <div className="font-mono-code text-xs text-[var(--sr-ink-secondary)] truncate mt-0.5">
                {origin}/admin
              </div>
            </div>
            <button type="button" onClick={() => void copyLink('admin')} className="sr-btn-secondary py-1.5 text-xs shrink-0">
              {copiedUrl === 'admin' ? <Check size={13} /> : <Copy size={13} />}
              {copiedUrl === 'admin' ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
      </div>

      <div className="sr-card p-6 space-y-5">
        <div>
          <h3 className="font-display font-semibold text-sm text-[var(--sr-ink)]">
            Administradores autorizados
          </h3>
          <p className="text-xs text-[var(--sr-ink-muted)] mt-0.5">
            Cree cuentas nominales para Jaime, PwC o técnicos de la DGFE para editar preguntas y descargar resultados.
          </p>
        </div>

        <form onSubmit={handleAddAdmin} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3 space-y-1">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Nombre completo</label>
            <input
              type="text"
              className="sr-input"
              placeholder="Ej. Jaime Berasategui"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="md:col-span-3 space-y-1">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Correo electrónico</label>
            <input
              type="email"
              className="sr-input"
              placeholder="nombre@juntadeandalucia.es"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Rol</label>
            <input
              type="text"
              className="sr-input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Clave personal</label>
            <input
              type="password"
              className="sr-input"
              placeholder="Mín. 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" disabled={saving} className="md:col-span-2 sr-btn-primary py-2.5">
            <UserPlus size={14} weight="bold" />
            {saving ? 'Guardando...' : 'Dar acceso'}
          </button>
        </form>

        {error && (
          <p className="text-xs" style={{ color: 'var(--sr-red-ink)' }}>
            {error}
          </p>
        )}

        <div className="divide-y divide-[var(--sr-border)] border border-[var(--sr-border)] rounded-[10px] bg-[var(--sr-bg-surface)]">
          {admins.length === 0 ? (
            <div className="p-4 text-xs text-[var(--sr-ink-muted)]">
              Aún no hay cuentas nominales guardadas. Actualmente el acceso está habilitado mediante la clave maestra compartida.
            </div>
          ) : (
            admins.map((a) => (
              <div key={a.id} className="p-4 flex items-center justify-between gap-3 text-xs sm:text-sm">
                <div>
                  <div className="font-medium text-[var(--sr-ink)]">
                    {a.name} <span className="text-xs text-[var(--sr-ink-muted)]">· {a.role}</span>
                  </div>
                  <div className="text-xs font-mono-code text-[var(--sr-ink-muted)]">{a.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemove(a.id)}
                  className="inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1.5 text-xs font-medium sr-badge-red"
                >
                  <Trash size={13} /> Revocar
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="sr-card p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-semibold text-sm text-[var(--sr-ink)]">
            Copia de seguridad de configuración (.json)
          </h3>
          <p className="text-xs text-[var(--sr-ink-muted)] mt-0.5">
            Descargue o importe la estructura completa (recuerde pulsar Publicar después).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={exportConfigJson} className="sr-btn-secondary">
            <DownloadSimple size={14} /> Exportar JSON
          </button>
          <label className="sr-btn-secondary cursor-pointer">
            <UploadSimple size={14} /> Importar JSON
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                void importConfigJson(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>
    </div>
  );
};
