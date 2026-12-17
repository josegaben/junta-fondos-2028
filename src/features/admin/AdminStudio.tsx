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
import { formatDateEs } from '../../utils/helpers';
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
      setResponses(list);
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
      );
      onConfigPublished(saved);
      setDraftConfig(saved);
      setHasUnsavedChanges(false);
      setChangeNote('');
      setPublishFeedback(`Publicado correctamente (v${saved.version})`);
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
    const restored = await restoreConfigSnapshot(pathname);
    onConfigPublished(restored);
    setDraftConfig(restored);
    setHistoryOpen(false);
    setHasUnsavedChanges(false);
    setPublishFeedback(`Versión restaurada (v${restored.version})`);
  };

  const handleLogout = async () => {
    await logoutAdmin();
    onLoggedOut();
  };

  return (
    <div className="min-h-screen bg-[var(--ja-bg)] flex flex-col">
      {/* Topbar del Estudio Admin */}
      <header className="sticky top-0 z-30 bg-white border-b border-[var(--ja-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <JuntaLogo subtitle="Estudio Admin No-Code · DGFE" />
            <span className="hidden lg:inline-flex items-center gap-1 rounded-full bg-[var(--ja-green-100)] text-[var(--ja-green-900)] px-2.5 py-0.5 text-xs font-bold">
              v{activeConfig.version} · {user.name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {publishFeedback && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ja-green-900)] bg-[var(--ja-green-50)] border border-[var(--ja-green-200)] rounded-lg px-2.5 py-1.5">
                <CheckCircle size={14} weight="fill" />
                {publishFeedback}
              </span>
            )}

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ja-border)] bg-white hover:bg-[var(--ja-bg)] px-3 py-1.5 text-xs font-semibold"
            >
              <Eye size={15} />
              Vista previa en vivo
            </button>

            <button
              type="button"
              onClick={() => void openHistory()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ja-border)] bg-white hover:bg-[var(--ja-bg)] px-3 py-1.5 text-xs font-semibold"
            >
              <ClockCounterClockwise size={15} />
              Historial
            </button>

            {hasUnsavedChanges && (
              <input
                type="text"
                className="rounded-lg border border-[var(--ja-border)] px-2.5 py-1.5 text-xs w-44 hidden xl:block"
                placeholder="Nota breve del cambio..."
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
              />
            )}

            <button
              type="button"
              disabled={publishing || !hasUnsavedChanges}
              onClick={() => void handlePublish()}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                hasUnsavedChanges
                  ? 'bg-[var(--ja-green-700)] hover:bg-[var(--ja-green-900)] text-white shadow-sm'
                  : 'bg-[var(--ja-bg)] text-[var(--ja-muted)] border border-[var(--ja-border)]'
              }`}
            >
              <CloudArrowUp size={15} weight="bold" />
              {publishing
                ? 'Publicando...'
                : hasUnsavedChanges
                  ? 'Publicar cambios'
                  : 'Sin cambios pendientes'}
            </button>

            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ja-border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--ja-bg)]"
            >
              <ArrowLeft size={14} /> Ver consulta
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Cerrar sesión Admin"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--ja-red-700)] hover:bg-[var(--ja-red-50)]"
            >
              <SignOut size={15} />
            </button>
          </div>
        </div>

        {/* Subbarra de pestañas del Estudio */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-[var(--ja-border)]/70">
          {(
            [
              { key: 'builder', label: 'Editor de Formulario', icon: <Sliders size={15} /> },
              { key: 'catalogs', label: 'Catálogos y Contenidos', icon: <Books size={15} /> },
              {
                key: 'responses',
                label: `Respuestas y Dataset (${responses.length})`,
                icon: <ListChecks size={15} />,
              },
              { key: 'analytics', label: 'Análisis y Síntesis', icon: <ChartBar size={15} /> },
              { key: 'team', label: 'Equipo Admin y Enlaces', icon: <Users size={15} /> },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition whitespace-nowrap ${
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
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
        {tab === 'analytics' && <AnalyticsTab responses={responses} />}
        {tab === 'team' && (
          <TeamAndLinksTab
            admins={admins}
            onAdminsChange={onAdminsChange}
            draftConfig={draftConfig}
            onImportConfig={(cfg) => handleDraftChange(cfg)}
          />
        )}
      </main>

      {/* Modal Vista previa en vivo del borrador de configuración */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex flex-col">
          <div className="bg-[#152019] text-white px-4 sm:px-6 py-3 flex items-center justify-between">
            <div className="text-xs sm:text-sm font-semibold">
              Vista previa en vivo de tus cambios (aún {hasUnsavedChanges ? 'sin publicar' : 'publicados'})
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-semibold"
            >
              <X size={15} /> Cerrar vista previa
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

      {/* Drawer Historial de versiones */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-[var(--ja-border)]">
            <div className="px-5 py-4 border-b border-[var(--ja-border)] flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[var(--ja-ink)]">
                Historial de versiones publicadas
              </h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--ja-bg)]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {loadingHistory ? (
                <p className="text-xs text-[var(--ja-muted)]">Cargando historial...</p>
              ) : historyList.length === 0 ? (
                <p className="text-xs text-[var(--ja-muted)]">
                  Aún no hay versiones anteriores archivadas. Se guardarán automáticamente cada vez que publiques un
                  cambio.
                </p>
              ) : (
                historyList.map((item) => (
                  <div
                    key={item.pathname}
                    className="rounded-xl border border-[var(--ja-border)] p-3.5 space-y-2 bg-[var(--ja-surface-alt)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-xs font-bold text-[var(--ja-green-900)]">
                        Versión v{item.version}
                      </span>
                      <span className="text-[11px] text-[var(--ja-muted)]">
                        {formatDateEs(item.updatedAt)}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--ja-ink)]">{item.changeNote || 'Sin nota'}</div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--ja-muted)]">
                      <span>Por: {item.updatedBy}</span>
                      <button
                        type="button"
                        onClick={() => void handleRestore(item.pathname)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--ja-green-700)] text-[var(--ja-green-900)] bg-white px-2.5 py-1 font-semibold hover:bg-[var(--ja-green-50)]"
                      >
                        <ArrowCounterClockwise size={13} /> Restaurar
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
