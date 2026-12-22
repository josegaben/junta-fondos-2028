import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  Check,
  CloudCheck,
  Copy,
  FilePdf,
  FolderOpen,
  GearSix,
  PlayCircle,
  X,
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { JuntaLogo } from '../../components/JuntaLogo';
import { buildPresentationExampleResponse } from '../../data/demoResponses';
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
import { exportResponseToPdf } from '../../utils/exportPdf';
import {
  createEmptyResponse,
  getActiveFieldsForBlock,
  getPresentationMode,
  getStepLabel,
  isFieldMissing,
  normalizeConsultationResponse,
} from '../../utils/helpers';
import { Block1IntroAndId } from './Block1IntroAndId';
import { Block2Alignment } from './Block2Alignment';
import { Block3Actions } from './Block3Actions';
import { Block4SummaryAndSign } from './Block4SummaryAndSign';
import { TypeformWizard } from './TypeformWizard';

interface ConsultationShellProps {
  config: FormConfig;
  onOpenAdmin: () => void;
  previewMode?: boolean;
}

const LOCAL_DRAFT_KEY = 'ja_dgfe_2028_active_draft_v1';

const STEP_IDS: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];

export const ConsultationShell: React.FC<ConsultationShellProps> = ({
  config,
  onOpenAdmin,
  previewMode = false,
}) => {
  const [activeBlock, setActiveBlock] = useState<1 | 2 | 3 | 4>(1);
  const [response, setResponse] = useState<ConsultationResponse>(() => {
    if (!previewMode && typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
        if (raw) {
          return normalizeConsultationResponse(JSON.parse(raw) as ConsultationResponse);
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
          const normalized = normalizeConsultationResponse(loaded);
          setResponse(normalized);
          localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(normalized));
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
    if (previewMode || response.isDemo || typeof window === 'undefined') return;
    try {
      localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(response));
    } catch {
      /* ignore */
    }
  }, [response, previewMode]);

  const persistToCloud = useCallback(
    async (draft: ConsultationResponse) => {
      if (previewMode || draft.isDemo) return draft;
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
    if (previewMode || response.isDemo) return;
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
    if (previewMode || response.isDemo) {
      const next: ConsultationResponse = {
        ...response,
        traceCode: response.traceCode || 'DGFE-2028-PREVIEW',
        editToken: response.editToken || 'preview-token',
        contentHash:
          response.contentHash ||
          '9e2a4b7c18d054e1f6a92c4017d8b3e245c7a901b2d3e4f5061728394a5b6c7d',
        status: 'enviada',
        submittedAt: response.submittedAt || new Date().toISOString(),
      };
      setResponse(next);
      exportResponseToPdf(next, config);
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
      const normalized = normalizeConsultationResponse(saved);
      setResponse(normalized);
      setSaveState('saved');
      exportResponseToPdf(normalized, config);
    } catch (err) {
      setSaveState('error');
      setSaveError(err instanceof Error ? err.message : 'No se pudo confirmar el envío.');
    }
  };

  const handleUploadSignedPdf = async (file: File) => {
    if (previewMode || response.isDemo) return;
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
      setRecoverError('Indique el código de trazabilidad y la clave o enlace de recuperación.');
      return;
    }

    try {
      setRecoverLoading(true);
      const loaded = await recoverConsultationResponse(code, token);
      setResponse(normalizeConsultationResponse(loaded));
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

  const handleLoadExample = () => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    const example = buildPresentationExampleResponse(config.version);
    setResponse(example);
    setShowValidationErrors(false);
    setSaveState('idle');
    setSaveError(null);
  };

  const copyRecoveryLink = async () => {
    if (!response.traceCode || !response.editToken) return;
    const url = `${window.location.origin}/?trace=${encodeURIComponent(response.traceCode)}&token=${encodeURIComponent(response.editToken)}`;
    await navigator.clipboard.writeText(url);
    setCopiedRecovery(true);
    setTimeout(() => setCopiedRecovery(false), 2200);
  };

  const statusMeta =
    config.status === 'piloto'
      ? { label: 'Versión piloto', cls: 'ja-badge-amber' }
      : config.status === 'abierta'
        ? { label: 'Plazo abierto', cls: 'ja-badge-green' }
        : { label: 'Plazo cerrado', cls: 'ja-badge-red' };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--ja-bg)] text-[var(--ja-ink)]">
      {/* Franja superior oficial Junta de Andalucía */}
      {!previewMode && <div className="h-[3px] w-full bg-[var(--ja-green-700)]" />}

      {/* Cabecera blanca institucional limpia */}
      {!previewMode && (
        <header className="sticky top-0 z-30 bg-white border-b border-[var(--ja-border)]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <JuntaLogo subtitle="Dirección General de Fondos Europeos" />

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {response.traceCode && (
                <button
                  type="button"
                  onClick={copyRecoveryLink}
                  className="hidden md:inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-semibold ja-badge-green transition hover:opacity-90"
                  title="Copiar enlace para retomar este borrador más tarde"
                >
                  <CloudCheck size={14} weight="bold" />
                  <span className="font-mono-code">{response.traceCode}</span>
                  <Copy size={12} />
                  {copiedRecovery && <span>Copiado</span>}
                </button>
              )}

              {saveState === 'saving' && (
                <span className="text-xs text-[var(--ja-muted)] px-1.5">Guardando…</span>
              )}
              {saveState === 'error' && (
                <span className="text-xs font-medium px-1.5" style={{ color: 'var(--ja-red-ink)' }} title={saveError || ''}>
                  Error al guardar
                </span>
              )}

              {config.status === 'piloto' && (
                <button
                  type="button"
                  onClick={handleLoadExample}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--ja-green-700)] bg-[var(--ja-green-50)] hover:bg-[var(--ja-green-100)] text-[var(--ja-green-900)] py-1.5 px-3 text-[13px] font-semibold transition"
                  title="Rellenar automáticamente los 4 bloques con un ejemplo completo (no se guarda en la base de datos)"
                >
                  <PlayCircle size={16} weight="duotone" />
                  <span className="hidden sm:inline">Cargar ejemplo</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setRecoverOpen(true)}
                className="ja-btn-secondary py-1.5 px-3 text-[13px]"
              >
                <FolderOpen size={15} />
                <span className="hidden sm:inline">Retomar borrador</span>
              </button>

              <button
                type="button"
                onClick={handleStartNew}
                className="ja-btn-ghost py-1.5 px-2.5 text-[13px]"
                title="Empezar una nueva consulta en blanco"
              >
                <ArrowCounterClockwise size={15} />
                <span className="hidden lg:inline">Nueva</span>
              </button>

              <span className="h-5 w-px bg-[var(--ja-border)] mx-0.5 hidden sm:block" aria-hidden="true" />

              <button
                type="button"
                onClick={onOpenAdmin}
                className="ja-btn-ghost py-1.5 px-2.5 text-[13px]"
                title="Acceso para editores y DGFE"
              >
                <GearSix size={15} />
                <span className="hidden sm:inline">Admin</span>
              </button>
            </div>
          </div>

          {/* Barra única de progreso de los 4 pasos */}
          <div className="border-t border-[var(--ja-border)] bg-[#fcfdfc]">
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
              <nav aria-label="Pasos de la consulta" className="grid grid-cols-4">
                {STEP_IDS.map((stepId) => {
                  const fullLabel = getStepLabel(config, stepId);
                  const isActive = activeBlock === stepId;
                  const isDone = activeBlock > stepId;
                  return (
                    <button
                      key={stepId}
                      type="button"
                      onClick={() => goToBlock(stepId)}
                      className={`group flex items-center gap-2.5 py-3 px-2 sm:px-3 border-b-2 text-left transition ${
                        isActive
                          ? 'border-[var(--ja-green-700)] text-[var(--ja-green-900)]'
                          : isDone
                            ? 'border-[var(--ja-green-200)] text-[var(--ja-ink)] hover:border-[var(--ja-green-700)]'
                            : 'border-transparent text-[var(--ja-muted)] hover:text-[var(--ja-ink)]'
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shrink-0 tabular-nums transition ${
                          isActive
                            ? 'bg-[var(--ja-green-700)] text-white'
                            : isDone
                              ? 'bg-[var(--ja-green-100)] text-[var(--ja-green-900)]'
                              : 'bg-[#eaeeeb] text-[var(--ja-secondary)]'
                        }`}
                      >
                        {isDone ? <Check size={13} weight="bold" /> : stepId}
                      </span>
                      <span className="min-w-0 truncate text-[12px] sm:text-[13.5px] font-semibold">
                        {fullLabel}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        </header>
      )}

      {/* Aviso breve de estado cerrado o barra de ejemplo en presentación */}
      {!previewMode && response.isDemo && (
        <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 pt-5">
          <div className="rounded-[8px] border border-[var(--ja-green-200)] bg-[var(--ja-green-50)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13.5px]">
            <div className="text-[var(--ja-green-900)]">
              <strong>Ejemplo cargado para presentación</strong>
              <span className="text-[var(--ja-secondary)]">
                {' '}
                · {response.respondent.consejeriaName} ({response.respondent.selectedFunds.join(' y ')} · {response.actions.length} actuaciones). No se guarda en el listado real.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => exportResponseToPdf(response, config)}
                className="ja-btn-primary py-1.5 px-3 text-xs"
              >
                <FilePdf size={15} weight="bold" />
                Ver PDF de ejemplo
              </button>
              <button
                type="button"
                onClick={() => goToBlock(4)}
                className="ja-btn-secondary py-1.5 px-3 text-xs"
              >
                Ir al paso 4
              </button>
              <button
                type="button"
                onClick={handleStartNew}
                className="ja-btn-ghost py-1.5 px-2.5 text-xs"
              >
                Limpiar ejemplo
              </button>
            </div>
          </div>
        </div>
      )}

      {!previewMode && config.status === 'cerrada' && (
        <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 pt-5">
          <div className="rounded-[8px] px-4 py-3 text-sm ja-badge-amber">
            El plazo ordinario de la consulta figura como <strong>cerrado</strong>. Puede revisar o descargar su borrador o contactar con la DGFE.
          </div>
        </div>
      )}

      {/* Contenido principal — directo al grano */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-7 sm:py-9">
        {getPresentationMode(config) === 'typeform' ? (
          <TypeformWizard
            config={config}
            response={response}
            statusMeta={statusMeta}
            onUpdateRespondent={handleUpdateRespondent}
            onUpdateBlock1Answer={handleUpdateBlock1Answer}
            onUpdateAlignments={handleUpdateAlignments}
            onUpdateBlock2Answer={handleUpdateBlock2Answer}
            onUpdateActions={handleUpdateActions}
            onUpdateBlock4Answer={handleUpdateBlock4Answer}
            onConfirmSubmission={handleConfirmSubmission}
            onUploadSignedPdf={handleUploadSignedPdf}
            isSaving={saveState === 'saving'}
            activeBlock={activeBlock}
            onSyncBlock={setActiveBlock}
          />
        ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeBlock}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            {activeBlock === 1 && (
              <Block1IntroAndId
                config={config}
                response={response}
                statusMeta={statusMeta}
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
                onUpdateAlignments={handleUpdateAlignments}
                onUpdateActions={handleUpdateActions}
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
        )}
      </main>

      {/* Pie institucional sobrio */}
      {!previewMode && (
        <footer className="border-t border-[var(--ja-border)] bg-white py-5 mt-8">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--ja-muted)]">
            <span>{config.organismo} · Consulta preparatoria 2028-2034</span>
            <div className="flex items-center gap-4">
              <span className="font-mono-code text-xs">Versión v{config.version}</span>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="text-[var(--ja-secondary)] hover:text-[var(--ja-green-900)] font-semibold hover:underline"
              >
                Acceso Administración
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Modal Retomar Borrador */}
      {recoverOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-[10px] border border-[var(--ja-border)] max-w-md w-full p-6 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[var(--ja-ink)]">
                Retomar borrador guardado
              </h3>
              <button
                type="button"
                onClick={() => setRecoverOpen(false)}
                className="p-1.5 rounded-[6px] text-[var(--ja-muted)] hover:bg-[#edf1ee]"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-[13.5px] text-[var(--ja-secondary)] leading-relaxed">
              Pegue el enlace de recuperación que guardó anteriormente o introduzca su código y clave de borrador.
            </p>
            <form onSubmit={handleRecoverSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">
                  Código de trazabilidad (o enlace completo)
                </label>
                <input
                  type="text"
                  className="ja-input font-mono-code text-sm"
                  placeholder="DGFE-2028-20270115-AB12"
                  value={recoverCode}
                  onChange={(e) => setRecoverCode(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">
                  Clave de recuperación
                </label>
                <input
                  type="text"
                  className="ja-input font-mono-code text-sm"
                  placeholder="Token incluido en su enlace"
                  value={recoverToken}
                  onChange={(e) => setRecoverToken(e.target.value)}
                />
              </div>
              {recoverError && (
                <p className="text-[13px] font-medium" style={{ color: 'var(--ja-red-ink)' }}>
                  {recoverError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRecoverOpen(false)}
                  className="ja-btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={recoverLoading}
                  className="ja-btn-primary"
                >
                  {recoverLoading ? 'Buscando…' : 'Abrir borrador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
