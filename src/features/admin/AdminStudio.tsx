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
  Moon,
  SignOut,
  Sliders,
  Sun,
  Users,
  X,
} from '@phosphor-icons/react';
import { JuntaLogo } from '../../components/JuntaLogo';
import { useTheme } from '../../components/ThemeContext';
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
  const { theme, toggleTheme } = useTheme();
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
    const restored = await restoreConfigSnapshot(pathname);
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
    <div className="min-h-dvh bg-[var(--sr-bg-base)] text-[var(--sr-ink)] flex flex-col">
      {/* Topbar Obsidian del Estudio Admin */}
      <header
        className="sticky top-0 z-30 border-b border-[var(--sr-border)] backdrop-blur-md"
        style={{ backgroundColor: 'var(--sr-bg-header)' }}
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <JuntaLogo subtitle="Estudio Admin No-Code" />
            <span className="hidden lg:inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11px] font-mono-code sr-badge-ok">
              v{activeConfig.version} · {user.name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {publishFeedback && (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-code rounded-[6px] px-2.5 py-1 sr-badge-ok">
                <CheckCircle size={13} weight="fill" />
                {publishFeedback}
              </span>
            )}

            <button type="button" onClick={() => setPreviewOpen(true)} className="sr-btn-secondary py-1.5 text-xs">
              <Eye size={14} />
              <span className="hidden sm:inline">Vista previa</span>
            </button>

            <button type="button" onClick={() => void openHistory()} className="sr-btn-secondary py-1.5 text-xs">
              <ClockCounterClockwise size={14} />
              <span className="hidden sm:inline">Historial</span>
            </button>

            {hasUnsavedChanges && (
              <input
                type="text"
                className="sr-input w-44 py-1.5 text-xs hidden xl:block"
                placeholder="Nota del cambio..."
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
              />
            )}

            <button
              type="button"
              disabled={publishing || !hasUnsavedChanges}
              onClick={() => void handlePublish()}
              className="sr-btn-primary"
            >
              <CloudArrowUp size={14} weight="bold" />
              {publishing ? 'Publicando...' : hasUnsavedChanges ? 'Publicar' : 'Al día'}
            </button>

            <button type="button" onClick={onExitAdmin} className="sr-btn-secondary py-1.5 text-xs">
              <ArrowLeft size={13} />
              <span className="hidden sm:inline">Consulta</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] text-[var(--sr-ink-secondary)] hover:text-[var(--sr-ink)] hover:bg-[var(--sr-btn-sec-bg-hover)] transition"
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Cerrar sesión Admin"
              className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] transition sr-badge-red"
            >
              <SignOut size={15} />
            </button>
          </div>
        </div>

        {/* Pestañas */}
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 flex items-center gap-1 overflow-x-auto border-t border-[var(--sr-border)]">
          {(
            [
              { key: 'builder', label: 'Editor de Formulario', icon: <Sliders size={14} /> },
              { key: 'catalogs', label: 'Catálogos y Contenidos', icon: <Books size={14} /> },
              {
                key: 'responses',
                label: `Respuestas (${responses.length})`,
                icon: <ListChecks size={14} />,
              },
              { key: 'analytics', label: 'Análisis y Síntesis', icon: <ChartBar size={14} /> },
              { key: 'team', label: 'Equipo y Enlaces', icon: <Users size={14} /> },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-[13px] font-medium border-b-2 transition whitespace-nowrap ${
                  active
                    ? 'border-[var(--sr-ink)] text-[var(--sr-ink)]'
                    : 'border-transparent text-[var(--sr-ink-muted)] hover:text-[var(--sr-ink)]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-8 py-7 sm:py-9">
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

      {/* Modal Vista previa en vivo */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex flex-col">
          <div className="bg-[var(--sr-bg-elevated)] border-b border-[var(--sr-border)] text-[var(--sr-ink)] px-4 sm:px-6 py-3 flex items-center justify-between">
            <div className="text-xs sm:text-sm font-medium">
              Vista previa en vivo ({hasUnsavedChanges ? 'cambios sin publicar' : 'versión publicada'})
            </div>
            <button type="button" onClick={() => setPreviewOpen(false)} className="sr-btn-primary">
              <X size={14} weight="bold" /> Cerrar vista previa
            </button>
          </div>
          <div className="flex-1 overflow-y-auto bg-[var(--sr-bg-base)]">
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
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex justify-end">
          <div
            className="w-full max-w-md h-full flex flex-col border-l border-[var(--sr-border-strong)]"
            style={{ backgroundColor: 'var(--sr-bg-modal)' }}
          >
            <div className="px-5 py-4 border-b border-[var(--sr-border)] flex items-center justify-between">
              <h3 className="font-display font-semibold text-base tracking-[-0.02em]">
                Historial de versiones
              </h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="p-1.5 rounded-lg text-[var(--sr-ink-muted)] hover:text-[var(--sr-ink)] hover:bg-[var(--sr-btn-sec-bg-hover)]"
              >
                <X size={17} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {loadingHistory ? (
                <p className="text-xs text-[var(--sr-ink-muted)]">Cargando historial...</p>
              ) : historyList.length === 0 ? (
                <p className="text-xs text-[var(--sr-ink-muted)] leading-relaxed">
                  Aún no hay versiones anteriores archivadas. Se guardarán automáticamente cada vez que publique un cambio.
                </p>
              ) : (
                historyList.map((item) => (
                  <div
                    key={item.pathname}
                    className="rounded-[12px] border border-[var(--sr-border)] p-4 space-y-2.5 bg-[var(--sr-bg-surface)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-xs font-semibold text-[var(--ja-accent)]">
                        Versión v{item.version}
                      </span>
                      <span className="text-[11px] text-[var(--sr-ink-muted)] tabular-nums">
                        {formatDateEs(item.updatedAt)}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--sr-ink)]">{item.changeNote || 'Sin nota'}</div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--sr-ink-muted)]">
                      <span>Por: {item.updatedBy}</span>
                      <button
                        type="button"
                        onClick={() => void handleRestore(item.pathname)}
                        className="sr-btn-secondary py-1 px-2.5 text-xs"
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
