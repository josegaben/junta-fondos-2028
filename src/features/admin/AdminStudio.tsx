import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowLeft,
  Books,
  ChartBar,
  CheckCircle,
  ClockCounterClockwise,
  CloudArrowUp,
  Eye,
  ListChecks,
  SignOut,
  Sliders,
  Users,
  X,
} from '@phosphor-icons/react';
import { JuntaLogo } from '../../components/JuntaLogo';
import type {
  AdminUserPublic,
  ConfigHistorySummary,
  ConsultationResponse,
  FormConfig,
} from '../../types/schema';
import {
  fetchAllResponses,
  fetchConfigHistory,
  logoutAdmin,
  publishConfig,
  restoreConfigSnapshot,
} from '../../utils/apiClient';
import {
  formatDateEs,
  normalizeConsultationResponse,
  normalizeFormConfig,
} from '../../utils/helpers';
import { ConsultationShell } from '../consultation/ConsultationShell';
import { AnalyticsTab, TeamAndLinksTab } from './AnalyticsAndTeamTabs';
import { CatalogsTab } from './CatalogsTab';
import { FormBuilderTab } from './FormBuilderTab';
import { ResponsesTab } from './ResponsesTab';

interface AdminStudioProps {
  activeConfig: FormConfig;
  user: { email: string; name: string; role: string };
  admins: AdminUserPublic[];
  onAdminsChange: (next: AdminUserPublic[]) => void;
  onConfigPublished: (next: FormConfig) => void;
  onExitAdmin: () => void;
  onLoggedOut: () => void;
}

type StudioTab = 'builder' | 'catalogs' | 'responses' | 'analytics' | 'team';

export const AdminStudio: React.FC<AdminStudioProps> = ({
  activeConfig,
  user,
  admins,
  onAdminsChange,
  onConfigPublished,
  onExitAdmin,
  onLoggedOut,
}) => {
  const [tab, setTab] = useState<StudioTab>('builder');
  const [draftConfig, setDraftConfig] = useState<FormConfig>(activeConfig);
  const [changeNote, setChangeNote] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishFeedback, setPublishFeedback] = useState<string | null>(null);

  const [responses, setResponses] = useState<ConsultationResponse[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyList, setHistoryList] = useState<ConfigHistorySummary[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    setDraftConfig(activeConfig);
    setHasUnsavedChanges(false);
  }, [activeConfig]);

  const refreshResponses = useCallback(async () => {
    try {
      setLoadingResponses(true);
      const list = await fetchAllResponses();
      setResponses(list.map(normalizeConsultationResponse));
    } finally {
      setLoadingResponses(false);
    }
  }, []);

  useEffect(() => {
    void refreshResponses();
  }, [refreshResponses]);

  const handleDraftChange = (next: FormConfig) => {
    setDraftConfig(next);
    setHasUnsavedChanges(true);
    setPublishFeedback(null);
  };

  const handlePublish = async () => {
    try {
      setPublishing(true);
      setPublishFeedback(null);
      const saved = await publishConfig(
        draftConfig,
        changeNote.trim() || `Edición publicada por ${user.name}`,
        activeConfig.version === 1 ? activeConfig : undefined,
      );
      onConfigPublished(saved);
      setDraftConfig(saved);
      setHasUnsavedChanges(false);
      setChangeNote('');
      setPublishFeedback(`Publicado v${saved.version}`);
    } catch (err) {
      setPublishFeedback(err instanceof Error ? err.message : 'Error al publicar cambios.');
    } finally {
      setPublishing(false);
    }
  };

  const openHistory = async () => {
    setHistoryOpen(true);
    setLoadingHistory(true);
    try {
      const items = await fetchConfigHistory();
      setHistoryList(items);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleRestore = async (pathname: string) => {
    const restored = normalizeFormConfig(await restoreConfigSnapshot(pathname));
    onConfigPublished(restored);
    setDraftConfig(restored);
    setHistoryOpen(false);
    setHasUnsavedChanges(false);
    setPublishFeedback(`Restaurado v${restored.version}`);
  };

  const handleLogout = async () => {
    await logoutAdmin();
    onLoggedOut();
  };

  return (
    <div className="min-h-dvh bg-[var(--ja-bg)] text-[var(--ja-ink)] flex flex-col">
      <div className="h-[3px] w-full bg-[var(--ja-green-700)]" />

      <header className="sticky top-0 z-30 bg-white border-b border-[var(--ja-border)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <JuntaLogo subtitle="Panel de administración · DGFE" />
            <span className="hidden lg:inline-flex items-center rounded-[4px] px-2 py-0.5 text-xs font-semibold ja-badge-green">
              v{activeConfig.version} · {user.name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {publishFeedback && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-[5px] px-2.5 py-1.5 ja-badge-green">
                <CheckCircle size={14} weight="fill" />
                {publishFeedback}
              </span>
            )}

            <button type="button" onClick={() => setPreviewOpen(true)} className="ja-btn-secondary py-1.5 px-3 text-xs">
              <Eye size={14} />
              <span className="hidden sm:inline">Vista previa</span>
            </button>

            <button type="button" onClick={() => void openHistory()} className="ja-btn-secondary py-1.5 px-3 text-xs">
              <ClockCounterClockwise size={14} />
              <span className="hidden sm:inline">Historial</span>
            </button>

            {hasUnsavedChanges && (
              <input
                type="text"
                className="ja-input w-44 py-1.5 text-xs hidden xl:block"
                placeholder="Nota del cambio..."
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
              />
            )}

            <button
              type="button"
              disabled={publishing || !hasUnsavedChanges}
              onClick={() => void handlePublish()}
              className="ja-btn-primary py-1.5 px-3.5 text-xs"
            >
              <CloudArrowUp size={15} weight="bold" />
              {publishing ? 'Publicando…' : hasUnsavedChanges ? 'Publicar cambios' : 'Sin cambios'}
            </button>

            <button type="button" onClick={onExitAdmin} className="ja-btn-secondary py-1.5 px-3 text-xs">
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Ver consulta</span>
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Cerrar sesión"
              className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] ja-badge-red hover:opacity-90"
            >
              <SignOut size={15} />
            </button>
          </div>
        </div>

        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-[var(--ja-border)] bg-[#fcfdfc]">
          {(
            [
              { key: 'builder', label: 'Editor de preguntas', icon: <Sliders size={15} /> },
              { key: 'catalogs', label: 'Catálogos y contenidos', icon: <Books size={15} /> },
              {
                key: 'responses',
                label: `Respuestas (${responses.length})`,
                icon: <ListChecks size={15} />,
              },
              { key: 'analytics', label: 'Análisis y síntesis', icon: <ChartBar size={15} /> },
              { key: 'team', label: 'Equipo y enlaces', icon: <Users size={15} /> },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-[13.5px] font-semibold border-b-2 transition whitespace-nowrap ${
                  active
                    ? 'border-[var(--ja-green-700)] text-[var(--ja-green-900)]'
                    : 'border-transparent text-[var(--ja-muted)] hover:text-[var(--ja-ink)]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {tab === 'builder' && (
          <FormBuilderTab draftConfig={draftConfig} onChangeConfig={handleDraftChange} />
        )}
        {tab === 'catalogs' && (
          <CatalogsTab draftConfig={draftConfig} onChangeConfig={handleDraftChange} />
        )}
        {tab === 'responses' && (
          <ResponsesTab
            config={activeConfig}
            responses={responses}
            onRefresh={refreshResponses}
            loading={loadingResponses}
          />
        )}
        {tab === 'analytics' && <AnalyticsTab config={activeConfig} responses={responses} />}
        {tab === 'team' && (
          <TeamAndLinksTab
            admins={admins}
            onAdminsChange={onAdminsChange}
            draftConfig={draftConfig}
            onImportConfig={(cfg) => handleDraftChange(normalizeFormConfig(cfg))}
          />
        )}
      </main>

      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex flex-col">
          <div className="bg-[var(--ja-green-900)] text-white px-4 sm:px-6 py-3 flex items-center justify-between">
            <div className="text-sm font-semibold">
              Vista previa en vivo ({hasUnsavedChanges ? 'cambios sin publicar' : 'versión publicada'})
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-white text-[var(--ja-green-900)] px-3 py-1.5 text-xs font-bold"
            >
              <X size={14} weight="bold" /> Cerrar vista previa
            </button>
          </div>
          <div className="flex-1 overflow-y-auto bg-[var(--ja-bg)]">
            <ConsultationShell
              config={draftConfig}
              onOpenAdmin={() => setPreviewOpen(false)}
              previewMode
            />
          </div>
        </div>
      )}

      {historyOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col border-l border-[var(--ja-border)] shadow-xl">
            <div className="px-5 py-4 border-b border-[var(--ja-border)] flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[var(--ja-ink)]">
                Historial de versiones
              </h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="p-1.5 rounded-[6px] text-[var(--ja-muted)] hover:bg-[#edf1ee]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {loadingHistory ? (
                <p className="text-sm text-[var(--ja-muted)]">Cargando historial…</p>
              ) : historyList.length === 0 ? (
                <p className="text-sm text-[var(--ja-muted)] leading-relaxed">
                  Aún no hay versiones anteriores archivadas. Se guardarán automáticamente cada vez que publique un cambio.
                </p>
              ) : (
                historyList.map((item) => (
                  <div
                    key={item.pathname}
                    className="rounded-[8px] border border-[var(--ja-border)] p-4 space-y-2 bg-[var(--ja-surface-alt)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-xs font-semibold text-[var(--ja-green-900)]">
                        Versión v{item.version}
                      </span>
                      <span className="text-xs text-[var(--ja-muted)] tabular-nums">
                        {formatDateEs(item.updatedAt)}
                      </span>
                    </div>
                    <div className="text-[13.5px] text-[var(--ja-ink)]">{item.changeNote || 'Sin nota'}</div>
                    <div className="flex items-center justify-between text-xs text-[var(--ja-muted)]">
                      <span>Por: {item.updatedBy}</span>
                      <button
                        type="button"
                        onClick={() => void handleRestore(item.pathname)}
                        className="ja-btn-secondary py-1 px-2.5 text-xs"
                      >
                        <ArrowCounterClockwise size={12} /> Restaurar
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
