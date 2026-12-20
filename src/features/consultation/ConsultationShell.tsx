import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  CheckCircle,
  CloudCheck,
  Copy,
  FolderOpen,
  Moon,
  Sun,
  X,
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { JuntaGlassCube, JuntaLogo } from '../../components/JuntaLogo';
import { useTheme } from '../../components/ThemeContext';
import type {
  ActionProposalEntry,
  ConsultationResponse,
  FieldAnswerValue,
  FormConfig,
  StrategicAlignmentEntry,
} from '../../types/schema';
import {
  recoverConsultationResponse,
  saveConsultationResponse,
  uploadSignedPdf,
} from '../../utils/apiClient';
import { createEmptyResponse, getActiveFieldsForBlock, isFieldMissing } from '../../utils/helpers';
import { Block1IntroAndId } from './Block1IntroAndId';
import { Block2Alignment } from './Block2Alignment';
import { Block3Actions } from './Block3Actions';
import { Block4SummaryAndSign } from './Block4SummaryAndSign';

interface ConsultationShellProps {
  config: FormConfig;
  onOpenAdmin: () => void;
  previewMode?: boolean;
}

const LOCAL_DRAFT_KEY = 'ja_dgfe_2028_active_draft_v1';

const BLOCK_TABS: Array<{ id: 1 | 2 | 3 | 4; short: string; label: string }> = [
  { id: 1, short: '01', label: 'Contexto' },
  { id: 2, short: '02', label: 'Alineación' },
  { id: 3, short: '03', label: 'Actuaciones' },
  { id: 4, short: '04', label: 'Firma' },
];

export const ConsultationShell: React.FC<ConsultationShellProps> = ({
  config,
  onOpenAdmin,
  previewMode = false,
}) => {
  const { theme, toggleTheme } = useTheme();
  const [activeBlock, setActiveBlock] = useState<1 | 2 | 3 | 4>(1);
  const [viewMode, setViewMode] = useState<'guided' | 'all'>('guided');
  const [response, setResponse] = useState<ConsultationResponse>(() => {
    if (!previewMode && typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
        if (raw) {
          return JSON.parse(raw) as ConsultationResponse;
        }
      } catch {
        /* ignore */
      }
    }
    return createEmptyResponse(config);
  });

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [recoverOpen, setRecoverOpen] = useState(false);
  const [recoverCode, setRecoverCode] = useState('');
  const [recoverToken, setRecoverToken] = useState('');
  const [recoverError, setRecoverError] = useState<string | null>(null);
  const [recoverLoading, setRecoverLoading] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);

  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (previewMode || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const trace = params.get('trace');
    const token = params.get('token');
    if (trace && token) {
      setRecoverLoading(true);
      recoverConsultationResponse(trace, token)
        .then((loaded) => {
          setResponse(loaded);
          localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(loaded));
          setSaveState('saved');
          window.history.replaceState({}, '', window.location.pathname);
        })
        .catch(() => {
          setRecoverCode(trace);
          setRecoverToken(token);
          setRecoverOpen(true);
        })
        .finally(() => setRecoverLoading(false));
    }
  }, [previewMode]);

  useEffect(() => {
    if (previewMode || typeof window === 'undefined') return;
    try {
      localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(response));
    } catch {
      /* ignore */
    }
  }, [response, previewMode]);

  const persistToCloud = useCallback(
    async (draft: ConsultationResponse) => {
      if (previewMode) return draft;
      if (!draft.respondent.consejeriaId && !draft.respondent.contactEmail) return draft;

      setSaveState('saving');
      setSaveError(null);
      try {
        const saved = await saveConsultationResponse({
          ...draft,
          configVersion: config.version,
        });
        setResponse((prev) => ({
          ...prev,
          traceCode: saved.traceCode,
          editToken: saved.editToken,
          contentHash: saved.contentHash,
          updatedAt: saved.updatedAt,
          submittedAt: saved.submittedAt,
          status: saved.status,
        }));
        setSaveState('saved');
        return saved;
      } catch (err) {
        setSaveState('error');
        setSaveError(err instanceof Error ? err.message : 'Error al guardar');
        return draft;
      }
    },
    [config.version, previewMode],
  );

  useEffect(() => {
    if (previewMode) return;
    if (!response.respondent.consejeriaId && !response.respondent.contactEmail) return;
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      void persistToCloud(response);
    }, 1100);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [
    response.respondent,
    response.block1Answers,
    response.alignments,
    response.actions,
    response.block2Answers,
    response.block4Answers,
    persistToCloud,
    previewMode,
  ]);

  const handleUpdateRespondent = (patch: Partial<ConsultationResponse['respondent']>) => {
    setResponse((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      respondent: { ...prev.respondent, ...patch },
    }));
  };

  const handleUpdateBlock1Answer = (fieldId: string, val: FieldAnswerValue) => {
    setResponse((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      block1Answers: { ...prev.block1Answers, [fieldId]: val },
    }));
  };

  const handleUpdateAlignments = (next: StrategicAlignmentEntry[]) => {
    setResponse((prev) => ({ ...prev, updatedAt: new Date().toISOString(), alignments: next }));
  };

  const handleUpdateBlock2Answer = (fieldId: string, val: FieldAnswerValue) => {
    setResponse((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      block2Answers: { ...prev.block2Answers, [fieldId]: val },
    }));
  };

  const handleUpdateActions = (next: ActionProposalEntry[]) => {
    setResponse((prev) => ({ ...prev, updatedAt: new Date().toISOString(), actions: next }));
  };

  const handleUpdateBlock4Answer = (fieldId: string, val: FieldAnswerValue) => {
    setResponse((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      block4Answers: { ...prev.block4Answers, [fieldId]: val },
    }));
  };

  const validateBlock1 = (): boolean => {
    const b1Fields = getActiveFieldsForBlock(config, 'block1');
    const missingId =
      !response.respondent.consejeriaId ||
      !response.respondent.centroDirectivoId ||
      (response.respondent.centroDirectivoId === '__otro__' &&
        !response.respondent.customCentroDirectivo?.trim()) ||
      !response.respondent.contactName.trim() ||
      !response.respondent.contactRole.trim() ||
      !response.respondent.contactEmail.trim();
    const missingCustom = b1Fields.some((f) => isFieldMissing(f, response.block1Answers[f.id]));
    return !missingId && !missingCustom;
  };

  const goToBlock = (target: 1 | 2 | 3 | 4) => {
    if (activeBlock === 1 && target > 1 && !previewMode) {
      if (!validateBlock1()) {
        setShowValidationErrors(true);
        return;
      }
    }
    setShowValidationErrors(false);
    setActiveBlock(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmSubmission = async () => {
    if (!validateBlock1()) {
      setShowValidationErrors(true);
      setActiveBlock(1);
      return;
    }
    if (previewMode) {
      setResponse((prev) => ({
        ...prev,
        traceCode: prev.traceCode || 'DGFE-2028-PREVIEW',
        status: 'enviada',
        submittedAt: new Date().toISOString(),
      }));
      return;
    }
    setSaveState('saving');
    try {
      const saved = await saveConsultationResponse({
        ...response,
        status: response.status === 'firmada' ? 'firmada' : 'enviada',
        submittedAt: response.submittedAt || new Date().toISOString(),
        configVersion: config.version,
      });
      setResponse(saved);
      setSaveState('saved');
    } catch (err) {
      setSaveState('error');
      setSaveError(err instanceof Error ? err.message : 'No se pudo confirmar el envío.');
    }
  };

  const handleUploadSignedPdf = async (file: File) => {
    if (previewMode) return;
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('No se pudo leer el archivo PDF.'));
      reader.readAsDataURL(file);
    });
    const updated = await uploadSignedPdf({
      id: response.id,
      traceCode: response.traceCode,
      editToken: response.editToken,
      filename: file.name,
      base64,
    });
    setResponse(updated);
  };

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoverError(null);
    let code = recoverCode.trim();
    let token = recoverToken.trim();

    if (code.includes('trace=') && code.includes('token=')) {
      try {
        const parsed = new URL(code);
        code = parsed.searchParams.get('trace') || code;
        token = parsed.searchParams.get('token') || token;
      } catch {
        /* ignore */
      }
    }

    if (!code || !token) {
      setRecoverError('Indique tanto el código de trazabilidad como la clave o enlace de recuperación.');
      return;
    }

    try {
      setRecoverLoading(true);
      const loaded = await recoverConsultationResponse(code, token);
      setResponse(loaded);
      setRecoverOpen(false);
      setRecoverCode('');
      setRecoverToken('');
      setSaveState('saved');
    } catch (err) {
      setRecoverError(err instanceof Error ? err.message : 'No se pudo recuperar el borrador.');
    } finally {
      setRecoverLoading(false);
    }
  };

  const handleStartNew = () => {
    const empty = createEmptyResponse(config);
    setResponse(empty);
    setActiveBlock(1);
    setShowValidationErrors(false);
    setSaveState('idle');
    if (!previewMode && typeof window !== 'undefined') {
      localStorage.removeItem(LOCAL_DRAFT_KEY);
    }
  };

  const copyRecoveryLink = async () => {
    if (!response.traceCode || !response.editToken) return;
    const url = `${window.location.origin}/?trace=${encodeURIComponent(response.traceCode)}&token=${encodeURIComponent(response.editToken)}`;
    await navigator.clipboard.writeText(url);
    setCopiedRecovery(true);
    setTimeout(() => setCopiedRecovery(false), 2200);
  };

  const statusLabel =
    config.status === 'piloto'
      ? 'Piloto'
      : config.status === 'abierta'
        ? 'Abierta'
        : 'Cerrada';

  const statusClass =
    config.status === 'piloto'
      ? 'sr-badge-amber'
      : config.status === 'abierta'
        ? 'sr-badge-ok'
        : 'sr-badge-red';

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--sr-bg-base)] text-[var(--sr-ink)]">
      {/* Cabecera fija minimalista 56px estilo speedrun.a16z.com */}
      {!previewMode && (
        <header
          className="sticky top-0 z-30 h-14 backdrop-blur-md border-b border-[var(--sr-border)]"
          style={{ backgroundColor: 'var(--sr-bg-header)' }}
        >
          <div className="max-w-[1320px] h-full mx-auto px-4 sm:px-8 flex items-center justify-between gap-4">
            <JuntaLogo />

            {/* Navegación centrada limpia */}
            <nav aria-label="Bloques" className="hidden md:flex items-center gap-6">
              {BLOCK_TABS.map((tab) => {
                const isActive = viewMode === 'guided' && activeBlock === tab.id;
                const isDone = activeBlock > tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setViewMode('guided');
                      goToBlock(tab.id);
                    }}
                    className={`inline-flex items-center gap-1.5 text-[13.5px] font-medium transition whitespace-nowrap ${
                      isActive
                        ? 'text-[var(--sr-ink)]'
                        : 'text-[var(--sr-ink-muted)] hover:text-[var(--sr-ink)]'
                    }`}
                  >
                    <span
                      className={`font-mono-code text-[11px] ${
                        isActive ? 'text-[var(--ja-accent)]' : 'opacity-65'
                      }`}
                    >
                      {tab.short}
                    </span>
                    <span>{tab.label}</span>
                    {isDone && (
                      <CheckCircle size={12} weight="fill" className="text-[var(--ja-accent)]" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Controles derecha */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setRecoverOpen(true)}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--sr-ink-secondary)] hover:text-[var(--sr-ink)] px-2 py-1 rounded-md transition"
                title="Retomar un borrador guardado"
              >
                <FolderOpen size={15} />
                <span className="hidden sm:inline">Retomar</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] text-[var(--sr-ink-secondary)] hover:text-[var(--sr-ink)] hover:bg-[var(--sr-btn-sec-bg-hover)] transition"
                title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              >
                {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              </button>

              <button
                type="button"
                onClick={onOpenAdmin}
                className="sr-btn-primary whitespace-nowrap"
              >
                Acceso Admin
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Hero arquitectónico estilo Speedrun */}
      <section className="sr-hero-backdrop border-b border-[var(--sr-border)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 pt-10 pb-8 sm:pt-14 sm:pb-10">
          <div className="flex flex-col items-center text-center gap-5 max-w-3xl mx-auto">
            <JuntaGlassCube size={64} />

            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className={`text-[11px] font-mono-code font-semibold px-2.5 py-0.5 rounded-[6px] ${statusClass}`}>
                {statusLabel.toUpperCase()} · v{config.version}
              </span>
              <span className="text-[11px] font-mono-code text-[var(--sr-ink-muted)] px-2.5 py-0.5 rounded-[6px] border border-[var(--sr-border)]">
                DGFE · 2028-2034
              </span>
              {response.traceCode && (
                <button
                  type="button"
                  onClick={copyRecoveryLink}
                  className="sr-chip text-[11px] font-mono-code py-0.5 px-2.5"
                  title="Copiar enlace personal para continuar más tarde"
                >
                  <CloudCheck size={13} weight="bold" className="text-[var(--ja-accent)]" />
                  <span>{response.traceCode}</span>
                  <Copy size={11} />
                  {copiedRecovery && <span className="text-[var(--ja-accent)]">Copiado</span>}
                </button>
              )}
              {saveState === 'saving' && (
                <span className="text-[11px] text-[var(--sr-ink-muted)]">Guardando...</span>
              )}
              {saveState === 'error' && (
                <span className="text-[11px]" style={{ color: 'var(--sr-red-ink)' }} title={saveError || ''}>
                  Error al guardar
                </span>
              )}
            </div>

            <h1 className="font-display font-semibold text-[clamp(2rem,4.6vw,3.75rem)] leading-[1.03] tracking-[-0.052em] text-[var(--sr-ink)]">
              {config.title}
            </h1>

            <p className="text-sm sm:text-base text-[var(--sr-ink-secondary)] leading-relaxed max-w-[60ch]">
              {config.subtitle}
            </p>

            {/* Controles de vista y nueva consulta */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setViewMode('guided')}
                className={`sr-chip ${viewMode === 'guided' ? 'sr-chip-selected' : ''}`}
              >
                Modo guiado
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`sr-chip ${viewMode === 'all' ? 'sr-chip-selected' : ''}`}
              >
                Vista completa
              </button>
              <button
                type="button"
                onClick={handleStartNew}
                className="sr-chip"
                title="Empezar una nueva consulta limpia"
              >
                <ArrowCounterClockwise size={13} />
                Nueva consulta
              </button>
            </div>
          </div>

          {/* Stepper de 4 Bloques */}
          {viewMode === 'guided' && (
            <nav
              aria-label="Progreso de los 4 bloques"
              className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-2.5"
            >
              {BLOCK_TABS.map((tab) => {
                const isActive = activeBlock === tab.id;
                const isDone = activeBlock > tab.id;
                const fullLabels: Record<1 | 2 | 3 | 4, string> = {
                  1: 'Marco e identificación',
                  2: 'Alineación estratégica',
                  3: 'Revisión y propuestas',
                  4: 'Resumen y firma',
                };
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => goToBlock(tab.id)}
                    className={`rounded-[10px] px-4 py-3 text-left transition border ${
                      isActive
                        ? 'bg-[var(--sr-btn-bg)] text-[var(--sr-btn-ink)] border-[var(--sr-btn-bg)]'
                        : 'bg-[var(--sr-bg-card)] text-[var(--sr-ink-secondary)] border-[var(--sr-border)] hover:border-[var(--sr-border-strong)] hover:text-[var(--sr-ink)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-code">
                      <span className={isActive ? 'opacity-70 font-semibold' : 'opacity-55'}>
                        BLOQUE {tab.short}
                      </span>
                      {isDone && (
                        <CheckCircle
                          size={14}
                          weight="fill"
                          style={{ color: isActive ? 'currentColor' : 'var(--ja-accent)' }}
                        />
                      )}
                    </div>
                    <div className="text-[13.5px] font-medium mt-1 truncate">
                      {fullLabels[tab.id]}
                    </div>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </section>

      {/* Contenido principal */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-8 sm:py-12">
        {config.status === 'cerrada' && !previewMode && (
          <div className="mb-6 rounded-[12px] px-4 py-3.5 text-sm sr-badge-amber">
            El periodo ordinario de consulta figura actualmente como <strong>cerrado</strong>. Puede consultar o
            descargar su borrador, o contactar con la DGFE si requiere reapertura.
          </div>
        )}

        {viewMode === 'guided' ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeBlock}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            >
              {activeBlock === 1 && (
                <Block1IntroAndId
                  config={config}
                  response={response}
                  onUpdateRespondent={handleUpdateRespondent}
                  onUpdateBlock1Answer={handleUpdateBlock1Answer}
                  onNext={() => goToBlock(2)}
                  showValidationErrors={showValidationErrors}
                />
              )}
              {activeBlock === 2 && (
                <Block2Alignment
                  config={config}
                  response={response}
                  onUpdateAlignments={handleUpdateAlignments}
                  onUpdateBlock2Answer={handleUpdateBlock2Answer}
                  onPrev={() => goToBlock(1)}
                  onNext={() => goToBlock(3)}
                  showValidationErrors={showValidationErrors}
                />
              )}
              {activeBlock === 3 && (
                <Block3Actions
                  config={config}
                  response={response}
                  onUpdateActions={handleUpdateActions}
                  onPrev={() => goToBlock(2)}
                  onNext={() => goToBlock(4)}
                />
              )}
              {activeBlock === 4 && (
                <Block4SummaryAndSign
                  config={config}
                  response={response}
                  onUpdateBlock4Answer={handleUpdateBlock4Answer}
                  onGoToBlock={goToBlock}
                  onPrev={() => goToBlock(3)}
                  onConfirmSubmission={handleConfirmSubmission}
                  onUploadSignedPdf={handleUploadSignedPdf}
                  isSaving={saveState === 'saving'}
                  showValidationErrors={showValidationErrors}
                />
              )}
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="space-y-12">
            <Block1IntroAndId
              config={config}
              response={response}
              onUpdateRespondent={handleUpdateRespondent}
              onUpdateBlock1Answer={handleUpdateBlock1Answer}
              onNext={() => setViewMode('guided')}
              showValidationErrors={showValidationErrors}
            />
            <Block2Alignment
              config={config}
              response={response}
              onUpdateAlignments={handleUpdateAlignments}
              onUpdateBlock2Answer={handleUpdateBlock2Answer}
              onPrev={() => goToBlock(1)}
              onNext={() => goToBlock(3)}
              showValidationErrors={showValidationErrors}
            />
            <Block3Actions
              config={config}
              response={response}
              onUpdateActions={handleUpdateActions}
              onPrev={() => goToBlock(2)}
              onNext={() => goToBlock(4)}
            />
            <Block4SummaryAndSign
              config={config}
              response={response}
              onUpdateBlock4Answer={handleUpdateBlock4Answer}
              onGoToBlock={(b) => {
                setViewMode('guided');
                setActiveBlock(b);
              }}
              onPrev={() => goToBlock(3)}
              onConfirmSubmission={handleConfirmSubmission}
              onUploadSignedPdf={handleUploadSignedPdf}
              isSaving={saveState === 'saving'}
              showValidationErrors={showValidationErrors}
            />
          </div>
        )}
      </main>

      {/* Footer minimalista de 3 columnas estilo speedrun.a16z.com */}
      {!previewMode && (
        <footer className="border-t border-[var(--sr-border)] bg-[var(--sr-bg-base)] mt-12">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-12">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pb-10 border-b border-[var(--sr-border)]">
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[var(--sr-ink)]">Consulta</div>
                <ul className="space-y-2 text-xs text-[var(--sr-ink-muted)]">
                  <li>
                    <button type="button" onClick={() => goToBlock(1)} className="hover:text-[var(--sr-ink)] transition">
                      Bloque 01 · Marco e identificación
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => goToBlock(2)} className="hover:text-[var(--sr-ink)] transition">
                      Bloque 02 · Alineación estratégica
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => goToBlock(3)} className="hover:text-[var(--sr-ink)] transition">
                      Bloque 03 · Revisión y propuestas
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => goToBlock(4)} className="hover:text-[var(--sr-ink)] transition">
                      Bloque 04 · Resumen y firma
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-semibold text-[var(--sr-ink)]">Gestión</div>
                <ul className="space-y-2 text-xs text-[var(--sr-ink-muted)]">
                  <li>
                    <button type="button" onClick={() => setRecoverOpen(true)} className="hover:text-[var(--sr-ink)] transition">
                      Retomar borrador guardado
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={onOpenAdmin} className="hover:text-[var(--sr-ink)] transition">
                      Estudio Admin No-Code
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={handleStartNew} className="hover:text-[var(--sr-ink)] transition">
                      Iniciar nueva consulta
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-semibold text-[var(--sr-ink)]">Trazabilidad</div>
                <p className="text-xs text-[var(--sr-ink-muted)] leading-relaxed max-w-[36ch]">
                  {config.organismo}. Exportación oficial en PDF lista para firma electrónica con huella SHA-256 y dataset consolidado en Excel.
                </p>
              </div>
            </div>

            <div className="pt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--sr-ink-muted)]">
              <span>© 2026–2027 Junta de Andalucía · Dirección General de Fondos Europeos</span>
              <span className="font-mono-code">Versión activa v{config.version} · Región UE cdg1</span>
            </div>
          </div>
        </footer>
      )}

      {/* Modal Retomar Borrador */}
      {recoverOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div
            className="rounded-[16px] border border-[var(--sr-border-strong)] max-w-md w-full p-6 space-y-4 shadow-2xl"
            style={{ backgroundColor: 'var(--sr-bg-modal)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-base tracking-[-0.02em] text-[var(--sr-ink)]">
                Retomar consulta guardada
              </h3>
              <button
                type="button"
                onClick={() => setRecoverOpen(false)}
                className="p-1.5 rounded-lg text-[var(--sr-ink-muted)] hover:text-[var(--sr-ink)] hover:bg-[var(--sr-btn-sec-bg-hover)]"
              >
                <X size={17} />
              </button>
            </div>
            <p className="text-xs text-[var(--sr-ink-muted)] leading-relaxed">
              Pegue el enlace completo de recuperación o introduzca su código de trazabilidad y clave de acceso.
            </p>
            <form onSubmit={handleRecoverSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--sr-ink-secondary)] mb-1.5">
                  Código de trazabilidad (o enlace completo)
                </label>
                <input
                  type="text"
                  className="sr-input font-mono-code"
                  placeholder="DGFE-2028-20270115-AB12"
                  value={recoverCode}
                  onChange={(e) => setRecoverCode(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--sr-ink-secondary)] mb-1.5">
                  Clave / Token de recuperación
                </label>
                <input
                  type="text"
                  className="sr-input font-mono-code"
                  placeholder="Token incluido en su enlace de borrador"
                  value={recoverToken}
                  onChange={(e) => setRecoverToken(e.target.value)}
                />
              </div>
              {recoverError && (
                <p className="text-xs" style={{ color: 'var(--sr-red-ink)' }}>
                  {recoverError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRecoverOpen(false)}
                  className="sr-btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={recoverLoading}
                  className="sr-btn-primary"
                >
                  {recoverLoading ? 'Buscando...' : 'Abrir borrador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
