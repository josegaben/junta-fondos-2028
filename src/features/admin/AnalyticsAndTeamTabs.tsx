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
  InstrumentStatus,
} from '../../types/schema';
import { addAdminUser, removeAdminUser } from '../../utils/apiClient';
import {
  formatEuroAmount,
  getAlignmentChallenges,
  getDecisionLabel,
  getEstimatedAmountField,
  INSTRUMENT_STATUS_LABELS,
  parseNumericAmount,
} from '../../utils/helpers';

interface AnalyticsTabProps {
  config: FormConfig;
  responses: ConsultationResponse[];
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ config, responses }) => {
  const stats = useMemo(() => {
    const allActions = responses.flatMap((r) => r.actions);
    const byDecision: Record<ActionDecision, number> = {
      eliminar: 0,
      mantener: 0,
      modificar: 0,
      nueva: 0,
    };
    const byParent = new Map<string, number>();
    const amountField = getEstimatedAmountField(config);
    let totalEstimatedEur = 0;
    for (const a of allActions) {
      byDecision[a.decision] = (byDecision[a.decision] || 0) + 1;
      const key = `[${a.fund}] ${a.parentLabel}`;
      byParent.set(key, (byParent.get(key) || 0) + 1);
      if (amountField) {
        const parsed = parseNumericAmount(a.fieldValues[amountField.id]);
        if (parsed !== null) totalEstimatedEur += parsed;
      }
    }

    const instrumentCounts = new Map<string, number>();
    const statusCounts: Record<InstrumentStatus, number> = {
      vigente: 0,
      en_elaboracion: 0,
      aprobacion_prevista: 0,
    };
    let totalChallenges = 0;
    for (const r of responses) {
      for (const al of r.alignments) {
        for (const ch of getAlignmentChallenges(al)) {
          totalChallenges += 1;
          for (const inst of ch.instruments) {
            const label = inst.name.trim();
            if (!label) continue;
            instrumentCounts.set(label, (instrumentCounts.get(label) || 0) + 1);
            statusCounts[inst.status] = (statusCounts[inst.status] || 0) + 1;
          }
        }
      }
    }

    return {
      totalActions: allActions.length,
      federCount: allActions.filter((a) => a.fund === 'FEDER').length,
      fseCount: allActions.filter((a) => a.fund === 'FSE+').length,
      totalEstimatedEur,
      totalChallenges,
      statusCounts,
      byDecision,
      topParents: [...byParent.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
      topInstruments: [...instrumentCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10),
    };
  }, [responses, config]);

  const maxParent = Math.max(1, ...stats.topParents.map(([, c]) => c));
  const maxInst = Math.max(1, ...stats.topInstruments.map(([, c]) => c));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="ja-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
              Distribución de propuestas 2028-2034
            </h3>
            <span className="text-xs text-[var(--ja-muted)] tabular-nums">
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
                    <span>{getDecisionLabel(config, dec)}</span>
                    <span className="font-mono-code tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#e8edea] overflow-hidden">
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

        <div className="ja-panel p-5 space-y-4">
          <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
            Objetivos Políticos / Prioridades con mayor actividad
          </h3>
          {stats.topParents.length === 0 ? (
            <p className="text-sm text-[var(--ja-muted)]">Sin actuaciones registradas todavía.</p>
          ) : (
            <div className="space-y-2.5">
              {stats.topParents.map(([label, count]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="truncate pr-2 font-medium text-[var(--ja-ink)]">{label}</span>
                    <span className="font-mono-code font-bold tabular-nums">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#e8edea] overflow-hidden">
                    <div
                      className="h-full bg-[var(--ja-green-600)]"
                      style={{ width: `${Math.round((count / maxParent) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="ja-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
            Instrumentos andaluces citados y retos 2028-2034 (Bloque 2)
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ja-muted)] tabular-nums">
            <span>{stats.totalChallenges} retos</span>
            <span>· {INSTRUMENT_STATUS_LABELS.vigente}: {stats.statusCounts.vigente}</span>
            <span>· {INSTRUMENT_STATUS_LABELS.en_elaboracion}: {stats.statusCounts.en_elaboracion}</span>
            <span>· {INSTRUMENT_STATUS_LABELS.aprobacion_prevista}: {stats.statusCounts.aprobacion_prevista}</span>
            {stats.totalEstimatedEur > 0 && (
              <span className="font-semibold text-[var(--ja-green-900)]">
                · Importe total estimado: {formatEuroAmount(stats.totalEstimatedEur)}
              </span>
            )}
          </div>
        </div>
        {stats.topInstruments.length === 0 ? (
          <p className="text-sm text-[var(--ja-muted)]">Sin instrumentos andaluces registrados todavía.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {stats.topInstruments.map(([name, count]) => (
              <div key={name} className="rounded-[6px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-3 space-y-1.5">
                <div className="flex justify-between text-xs gap-2">
                  <span className="font-semibold text-[var(--ja-ink)]">{name}</span>
                  <span className="font-mono-code font-bold text-[var(--ja-green-900)] shrink-0 tabular-nums">
                    {count}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--ja-border)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--ja-green-700)]"
                    style={{ width: `${Math.round((count / maxInst) * 100)}%` }}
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
    <div className="space-y-5">
      <div className="ja-panel p-5 space-y-4">
        <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
          Enlaces de acceso directo
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--ja-green-900)]">Enlace público para Consejerías</div>
              <div className="font-mono-code text-xs text-[var(--ja-muted)] truncate mt-0.5">{origin}/</div>
            </div>
            <button type="button" onClick={() => void copyLink('public')} className="ja-btn-secondary py-1.5 px-3 text-xs shrink-0">
              {copiedUrl === 'public' ? <Check size={14} /> : <Copy size={14} />}
              {copiedUrl === 'public' ? 'Copiado' : 'Copiar'}
            </button>
          </div>
          <div className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--ja-green-900)]">Panel de administración (Jaime / DGFE)</div>
              <div className="font-mono-code text-xs text-[var(--ja-muted)] truncate mt-0.5">{origin}/admin</div>
            </div>
            <button type="button" onClick={() => void copyLink('admin')} className="ja-btn-secondary py-1.5 px-3 text-xs shrink-0">
              {copiedUrl === 'admin' ? <Check size={14} /> : <Copy size={14} />}
              {copiedUrl === 'admin' ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
      </div>

      <div className="ja-panel p-5 space-y-4">
        <div>
          <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
            Administradores autorizados
          </h3>
          <p className="text-xs text-[var(--ja-muted)] mt-0.5">
            Cree cuentas nominales para Jaime, PwC o personal de la DGFE para editar preguntas y descargar resultados.
          </p>
        </div>

        <form onSubmit={handleAddAdmin} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3 space-y-1">
            <label className="block text-xs font-semibold">Nombre completo</label>
            <input
              type="text"
              className="ja-input"
              placeholder="Ej. Jaime Berasategui"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="md:col-span-3 space-y-1">
            <label className="block text-xs font-semibold">Correo electrónico</label>
            <input
              type="email"
              className="ja-input"
              placeholder="nombre@juntadeandalucia.es"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="block text-xs font-semibold">Rol</label>
            <input
              type="text"
              className="ja-input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="block text-xs font-semibold">Clave personal</label>
            <input
              type="password"
              className="ja-input"
              placeholder="Mín. 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" disabled={saving} className="md:col-span-2 ja-btn-primary py-2.5 text-xs">
            <UserPlus size={15} weight="bold" />
            {saving ? 'Guardando…' : 'Dar acceso'}
          </button>
        </form>

        {error && (
          <p className="text-xs font-medium" style={{ color: 'var(--ja-red-ink)' }}>
            {error}
          </p>
        )}

        <div className="divide-y divide-[var(--ja-border)] border border-[var(--ja-border)] rounded-[8px]">
          {admins.length === 0 ? (
            <div className="p-4 text-xs text-[var(--ja-muted)]">
              Aún no hay cuentas nominales guardadas. Actualmente el acceso está habilitado mediante la clave maestra compartida.
            </div>
          ) : (
            admins.map((a) => (
              <div key={a.id} className="p-3.5 flex items-center justify-between gap-3 text-sm">
                <div>
                  <div className="font-semibold text-[var(--ja-ink)]">
                    {a.name} <span className="text-xs font-normal text-[var(--ja-muted)]">· {a.role}</span>
                  </div>
                  <div className="text-xs font-mono-code text-[var(--ja-muted)]">{a.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemove(a.id)}
                  className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-xs font-semibold ja-badge-red"
                >
                  <Trash size={14} /> Revocar
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="ja-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
            Copia de seguridad de configuración (.json)
          </h3>
          <p className="text-xs text-[var(--ja-muted)] mt-0.5">
            Descargue o importe la estructura completa (recuerde pulsar Publicar cambios después).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={exportConfigJson} className="ja-btn-secondary text-xs">
            <DownloadSimple size={15} /> Exportar JSON
          </button>
          <label className="ja-btn-secondary text-xs cursor-pointer">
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
