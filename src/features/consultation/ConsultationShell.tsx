import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  CheckCircle,
  CloudCheck,
  Copy,
  FolderOpen,
  LockKey,
  SlidersHorizontal,
  X,
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { JuntaLogo } from '../../components/JuntaLogo';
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
  { id: 1, short: 'Bloque 1', label: 'Marco 2028-2034 e identificación' },
  { id: 2, short: 'Bloque 2', label: 'Alineación estratégica' },
  { id: 3, short: 'Bloque 3', label: 'Revisión y propuestas' },
  { id: 4, short: 'Bloque 4', label: 'Resumen y firma' },
];

export const ConsultationShell: React.FC<ConsultationShellProps> = ({
  config,
  onOpenAdmin,
  previewMode = false,
}) => {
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

  // Recuperar automáticamente si viene ?trace=...&token=... en la URL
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

  // Persistir borrador local inmediato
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

  // Autoguardado debounced en la nube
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

    // Permitir pegar el enlace completo de recuperación en el campo del código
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

  const statusBadge =
    config.status === 'piloto'
      ? { label: 'Entorno Piloto', cls: 'bg-[var(--ja-amber-100)] text-[var(--ja-amber-700)]' }
      : config.status === 'abierta'
        ? { label: 'Consulta Abierta', cls: 'bg-[var(--ja-green-100)] text-[var(--ja-green-900)]' }
        : { label: 'Consulta Cerrada', cls: 'bg-[var(--ja-red-50)] text-[var(--ja-red-700)]' };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ja-bg)]">
      {/* Cabecera institucional */}
      {!previewMode && (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[var(--ja-border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <JuntaLogo subtitle={config.organismo} />

            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusBadge.cls}`}>
                {statusBadge.label} · v{config.version}
              </span>

              {response.traceCode && (
                <button
                  type="button"
                  onClick={copyRecoveryLink}
                  title="Copiar enlace personal para continuar más tarde"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ja-green-200)] bg-[var(--ja-green-50)] px-2.5 py-1.5 text-xs font-medium text-[var(--ja-green-900)] hover:bg-[var(--ja-green-100)]"
                >
                  <CloudCheck size={15} weight="bold" />
                  <span className="font-mono-code hidden md:inline">{response.traceCode}</span>
                  <Copy size={13} />
                  <span>{copiedRecovery ? 'Enlace copiado' : 'Enlace borrador'}</span>
                </button>
              )}

              {saveState === 'saving' && (
                <span className="text-xs text-[var(--ja-muted)]">Guardando...</span>
              )}
              {saveState === 'error' && (
                <span className="text-xs text-[var(--ja-red-700)]" title={saveError || ''}>
                  Error al guardar
                </span>
              )}

              <button
                type="button"
                onClick={() => setRecoverOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ja-border)] bg-white hover:bg-[var(--ja-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ja-ink)]"
              >
                <FolderOpen size={15} />
                Retomar borrador
              </button>

              <button
                type="button"
                onClick={handleStartNew}
                title="Empezar una nueva consulta limpia"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--ja-border)] bg-white hover:bg-[var(--ja-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ja-muted)]"
              >
                <ArrowCounterClockwise size={14} />
                <span className="hidden sm:inline">Nueva</span>
              </button>

              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#152019] hover:bg-[#00522B] text-white px-3 py-1.5 text-xs font-semibold transition"
              >
                <LockKey size={14} weight="bold" />
                Acceso Admin
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Banner de título + barra de progreso */}
      <div className="bg-gradient-to-b from-[#00522b] to-[#006837] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="text-xs font-semibold uppercase tracking-widest text-[#c3dfc8]">
                Fondos Europeos 2028-2034 · Andalucía
              </div>
              <h1 className="font-display font-bold text-xl sm:text-3xl tracking-tight">
                {config.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#e6f2e8] leading-relaxed">{config.subtitle}</p>
            </div>

            <div className="inline-flex items-center rounded-xl bg-white/10 p-1 border border-white/15 shrink-0 self-start">
              <button
                type="button"
                onClick={() => setViewMode('guided')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'guided' ? 'bg-white text-[#00522b]' : 'text-white hover:bg-white/10'
                }`}
              >
                <SlidersHorizontal size={14} />
                Modo guiado
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'all' ? 'bg-white text-[#00522b]' : 'text-white hover:bg-white/10'
                }`}
              >
                Vista completa
              </button>
            </div>
          </div>

          {/* Stepper de 4 Bloques */}
          {viewMode === 'guided' && (
            <nav aria-label="Bloques de la consulta" className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              {BLOCK_TABS.map((tab) => {
                const isActive = activeBlock === tab.id;
                const isDone = activeBlock > tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => goToBlock(tab.id)}
                    className={`rounded-xl px-3.5 py-2.5 text-left transition border ${
                      isActive
                        ? 'bg-white text-[#00522b] border-white shadow-sm'
                        : isDone
                          ? 'bg-white/15 text-white border-white/25 hover:bg-white/20'
                          : 'bg-white/5 text-[#e6f2e8] border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider">
                      <span>{tab.short}</span>
                      {isDone && <CheckCircle size={14} weight="fill" />}
                    </div>
                    <div className="text-xs sm:text-sm font-semibold mt-0.5 truncate">{tab.label}</div>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>

      {/* Contenido principal */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {config.status === 'cerrada' && !previewMode && (
          <div className="mb-6 rounded-xl border border-[var(--ja-amber-200)] bg-[var(--ja-amber-100)] p-4 text-sm text-[#5c3d00]">
            El periodo ordinario de consulta figura actualmente como <strong>cerrado</strong>. Puede consultar o
            descargar su borrador, o contactar con la DGFE si requiere reapertura.
          </div>
        )}

        {viewMode === 'guided' ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeBlock}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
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
          <div className="space-y-8">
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

      {/* Pie institucional */}
      {!previewMode && (
        <footer className="border-t border-[var(--ja-border)] bg-white py-4">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ja-muted)]">
            <span>{config.organismo} · Consulta Programación 2028-2034</span>
            <span>Versión activa v{config.version}</span>
          </div>
        </footer>
      )}

      {/* Modal Retomar Borrador */}
      {recoverOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[var(--ja-border)] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[var(--ja-ink)]">
                Retomar consulta guardada
              </h3>
              <button
                type="button"
                onClick={() => setRecoverOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--ja-bg)]"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-[var(--ja-muted)]">
              Pegue el enlace completo de recuperación o introduzca su código de trazabilidad y clave de acceso.
            </p>
            <form onSubmit={handleRecoverSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                  Código de trazabilidad (o enlace completo)
                </label>
                <input
                  type="text"
                  className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm font-mono-code"
                  placeholder="DGFE-2028-20270115-AB12"
                  value={recoverCode}
                  onChange={(e) => setRecoverCode(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                  Clave / Token de recuperación
                </label>
                <input
                  type="text"
                  className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm font-mono-code"
                  placeholder="Token incluido en su enlace de borrador"
                  value={recoverToken}
                  onChange={(e) => setRecoverToken(e.target.value)}
                />
              </div>
              {recoverError && <p className="text-xs text-[var(--ja-red-700)]">{recoverError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRecoverOpen(false)}
                  className="rounded-xl border border-[var(--ja-border)] px-4 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={recoverLoading}
                  className="rounded-xl bg-[var(--ja-green-700)] text-white px-4 py-2 text-xs font-semibold hover:bg-[var(--ja-green-900)]"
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
