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
        <div className="ja-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
              Distribución de propuestas 2028-2034
            </h3>
            <span className="text-xs text-[var(--ja-muted)]">
              {stats.federCount} FEDER · {stats.fseCount} FSE+
            </span>
          </div>
          <div className="space-y-3">
            {(['mantener', 'modificar', 'nueva', 'eliminar'] as ActionDecision[]).map((dec) => {
              const count = stats.byDecision[dec];
              const pct = stats.totalActions ? Math.round((count / stats.totalActions) * 100) : 0;
              return (
                <div key={dec} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{DECISION_LABELS[dec]}</span>
                    <span className="font-mono-code">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[var(--ja-bg)] border border-[var(--ja-border)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--ja-green-700)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="ja-card p-5 space-y-4">
          <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
            Objetivos Políticos / Prioridades con mayor actividad
          </h3>
          {stats.topParents.length === 0 ? (
            <p className="text-xs text-[var(--ja-muted)]">Sin actuaciones registradas todavía.</p>
          ) : (
            <div className="space-y-2.5">
              {stats.topParents.map(([label, count]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="truncate pr-2 font-medium">{label}</span>
                    <span className="font-mono-code font-bold">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--ja-bg)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--ja-green-500)]"
                      style={{ width: `${Math.round((count / maxParent) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="ja-card p-5 space-y-4">
        <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
          Estrategias e instrumentos de planificación más vinculados (Bloque 2)
        </h3>
        {stats.topStrategies.length === 0 ? (
          <p className="text-xs text-[var(--ja-muted)]">Sin alineaciones registradas todavía.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {stats.topStrategies.map(([name, count]) => (
              <div key={name} className="rounded-xl border border-[var(--ja-border)] p-3 space-y-1.5">
                <div className="flex justify-between text-xs gap-2">
                  <span className="font-semibold text-[var(--ja-ink)]">{name}</span>
                  <span className="font-mono-code font-bold text-[var(--ja-green-900)] shrink-0">
                    {count}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--ja-bg)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--ja-green-700)]"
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
      {/* Enlaces de acceso */}
      <div className="ja-card p-5 space-y-4">
        <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
          Enlaces de acceso directo (Consejerías vs Administradores)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--ja-border)] p-4 flex items-center justify-between gap-3 bg-[var(--ja-surface-alt)]">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--ja-green-900)]">Enlace público para Consejerías</div>
              <div className="font-mono-code text-xs text-[var(--ja-muted)] truncate">{origin}/</div>
            </div>
            <button
              type="button"
              onClick={() => void copyLink('public')}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ja-border)] bg-white px-3 py-1.5 text-xs font-semibold shrink-0"
            >
              {copiedUrl === 'public' ? <Check size={14} /> : <Copy size={14} />}
              {copiedUrl === 'public' ? 'Copiado' : 'Copiar'}
            </button>
          </div>
          <div className="rounded-xl border border-[var(--ja-border)] p-4 flex items-center justify-between gap-3 bg-[var(--ja-surface-alt)]">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--ja-green-900)]">Enlace Estudio Admin (Jaime / DGFE)</div>
              <div className="font-mono-code text-xs text-[var(--ja-muted)] truncate">{origin}/admin</div>
            </div>
            <button
              type="button"
              onClick={() => void copyLink('admin')}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ja-border)] bg-white px-3 py-1.5 text-xs font-semibold shrink-0"
            >
              {copiedUrl === 'admin' ? <Check size={14} /> : <Copy size={14} />}
              {copiedUrl === 'admin' ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
      </div>

      {/* Gestión de administradores */}
      <div className="ja-card p-5 space-y-4">
        <div>
          <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
            Administradores autorizados (sin necesidad de acceso a Antigravity)
          </h3>
          <p className="text-xs text-[var(--ja-muted)]">
            Cree cuentas nominales para Jaime, el equipo de PwC o técnicos de la DGFE para editar preguntas y
            descargar resultados.
          </p>
        </div>

        <form onSubmit={handleAddAdmin} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold mb-1">Nombre completo</label>
            <input
              type="text"
              className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
              placeholder="Ej. Jaime Berasategui"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold mb-1">Correo electrónico</label>
            <input
              type="email"
              className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
              placeholder="nombre@juntadeandalucia.es"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">Rol</label>
            <input
              type="text"
              className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">Clave personal</label>
            <input
              type="password"
              className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
              placeholder="Mín. 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="md:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--ja-green-700)] text-white px-3 py-2.5 text-xs font-semibold"
          >
            <UserPlus size={15} />
            {saving ? 'Guardando...' : 'Dar acceso'}
          </button>
        </form>

        {error && <p className="text-xs text-[var(--ja-red-700)]">{error}</p>}

        <div className="divide-y divide-[var(--ja-border)] border border-[var(--ja-border)] rounded-xl">
          {admins.length === 0 ? (
            <div className="p-4 text-xs text-[var(--ja-muted)]">
              Aún no hay cuentas nominales guardadas (actualmente el acceso está habilitado mediante la clave maestra
              compartida). Añada arriba a Jaime o al equipo de la DGFE.
            </div>
          ) : (
            admins.map((a) => (
              <div key={a.id} className="p-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
                <div>
                  <div className="font-semibold text-[var(--ja-ink)]">
                    {a.name} <span className="text-xs font-normal text-[var(--ja-muted)]">· {a.role}</span>
                  </div>
                  <div className="text-xs font-mono-code text-[var(--ja-muted)]">{a.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemove(a.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ja-red-700)] hover:bg-[var(--ja-red-50)]"
                >
                  <Trash size={14} /> Revocar
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Respaldo JSON de configuración */}
      <div className="ja-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
            Copia de seguridad de estructura y preguntas (.json)
          </h3>
          <p className="text-xs text-[var(--ja-muted)]">
            Descargue toda la configuración del formulario o importe una copia previa (recuerde pulsar Publicar después).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportConfigJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ja-border)] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[var(--ja-bg)]"
          >
            <DownloadSimple size={15} /> Exportar JSON
          </button>
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ja-border)] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[var(--ja-bg)] cursor-pointer">
            <UploadSimple size={15} /> Importar JSON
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
