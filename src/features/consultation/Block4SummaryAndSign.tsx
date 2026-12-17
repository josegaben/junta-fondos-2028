import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle,
  Copy,
  FilePdf,
  FileXls,
  Fingerprint,
  PaperPlaneTilt,
  SealCheck,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import { DynamicFieldRenderer } from '../../components/DynamicFieldRenderer';
import type {
  ConsultationResponse,
  FieldAnswerValue,
  FormConfig,
} from '../../types/schema';
import { exportSingleResponseExcel } from '../../utils/exportExcel';
import { exportResponseToPdf } from '../../utils/exportPdf';
import {
  DECISION_LABELS,
  formatAnswerValue,
  formatDateEs,
  getActiveFieldsForBlock,
  getVisibleActionFields,
  isFieldMissing,
} from '../../utils/helpers';

interface Block4SummaryAndSignProps {
  config: FormConfig;
  response: ConsultationResponse;
  onUpdateBlock4Answer: (fieldId: string, val: FieldAnswerValue) => void;
  onGoToBlock: (block: 1 | 2 | 3 | 4) => void;
  onPrev: () => void;
  onConfirmSubmission: () => Promise<void>;
  onUploadSignedPdf: (file: File) => Promise<void>;
  isSaving: boolean;
  showValidationErrors: boolean;
}

export const Block4SummaryAndSign: React.FC<Block4SummaryAndSignProps> = ({
  config,
  response,
  onUpdateBlock4Answer,
  onGoToBlock,
  onPrev,
  onConfirmSubmission,
  onUploadSignedPdf,
  isSaving,
  showValidationErrors,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);

  const block4Fields = useMemo(() => getActiveFieldsForBlock(config, 'block4'), [config]);
  const block1Fields = useMemo(() => getActiveFieldsForBlock(config, 'block1'), [config]);
  const block2Fields = useMemo(() => getActiveFieldsForBlock(config, 'block2'), [config]);

  const checklist = useMemo(() => {
    const idOk =
      Boolean(response.respondent.consejeriaId) &&
      Boolean(response.respondent.centroDirectivoId) &&
      Boolean(response.respondent.contactName.trim()) &&
      Boolean(response.respondent.contactRole.trim()) &&
      Boolean(response.respondent.contactEmail.trim()) &&
      !block1Fields.some((f) => isFieldMissing(f, response.block1Answers[f.id]));

    const alignOk =
      response.alignments.length > 0 &&
      !block2Fields.some((f) => isFieldMissing(f, response.block2Answers[f.id]));

    const actionsOk = response.actions.length > 0;
    const block4Ok = !block4Fields.some((f) => isFieldMissing(f, response.block4Answers[f.id]));

    return { idOk, alignOk, actionsOk, block4Ok };
  }, [response, block1Fields, block2Fields, block4Fields]);

  const recoveryUrl = useMemo(() => {
    if (!response.traceCode || !response.editToken) return '';
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return `${base}/?trace=${encodeURIComponent(response.traceCode)}&token=${encodeURIComponent(response.editToken)}`;
  }, [response.traceCode, response.editToken]);

  const handleCopyRecovery = async () => {
    if (!recoveryUrl) return;
    await navigator.clipboard.writeText(recoveryUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Seleccione un archivo en formato PDF.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('El PDF supera el límite de 4 MB.');
      return;
    }
    try {
      setUploadingPdf(true);
      await onUploadSignedPdf(file);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Error al subir el PDF firmado.');
    } finally {
      setUploadingPdf(false);
    }
  };

  const federActions = response.actions.filter((a) => a.fund === 'FEDER');
  const fseActions = response.actions.filter((a) => a.fund === 'FSE+');

  return (
    <div className="space-y-6">
      <section className="ja-card overflow-hidden">
        <div className="ja-band-header px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <SealCheck size={20} weight="bold" />
            <h2 className="font-display font-bold text-base sm:text-lg">
              Bloque 4. Resumen, revisión final y firma de la consulta
            </h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/80 text-[var(--ja-green-900)]">
            {response.status === 'firmada'
              ? 'Firmada electrónicamente'
              : response.status === 'enviada'
                ? 'Confirmada · Lista para firma'
                : 'En revisión previa'}
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <p className="text-sm text-[var(--ja-ink)] leading-relaxed">{config.block4.introText}</p>

          {/* Checklist de revisión */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                block: 1 as const,
                title: '1. Identificación',
                ok: checklist.idOk,
                detail: response.respondent.consejeriaName
                  ? `${response.respondent.consejeriaName}`
                  : 'Faltan datos obligatorios',
              },
              {
                block: 2 as const,
                title: '2. Alineación estratégica',
                ok: checklist.alignOk,
                detail: `${response.alignments.length} OE vinculados`,
              },
              {
                block: 3 as const,
                title: '3. Actuaciones 2028-2034',
                ok: checklist.actionsOk,
                detail: `${federActions.length} FEDER · ${fseActions.length} FSE+`,
              },
            ].map((item) => (
              <button
                key={item.block}
                type="button"
                onClick={() => onGoToBlock(item.block)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  item.ok
                    ? 'border-[var(--ja-green-200)] bg-[var(--ja-green-50)]/70 hover:border-[var(--ja-green-600)]'
                    : 'border-[var(--ja-amber-200)] bg-[var(--ja-amber-100)]/60 hover:border-[var(--ja-amber-700)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--ja-ink)]">{item.title}</span>
                  {item.ok ? (
                    <CheckCircle size={17} weight="fill" className="text-[var(--ja-green-700)]" />
                  ) : (
                    <WarningCircle size={17} weight="fill" className="text-[var(--ja-amber-700)]" />
                  )}
                </div>
                <p className="text-xs text-[var(--ja-muted)] mt-1 truncate">{item.detail}</p>
                <span className="text-[11px] font-semibold text-[var(--ja-green-700)] mt-1 inline-block">
                  Revisar bloque
                </span>
              </button>
            ))}
          </div>

          {/* Resumen consolidado */}
          <div className="rounded-2xl border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 sm:p-5 space-y-4">
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[var(--ja-green-900)]">
              Vista consolidada de respuestas
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm bg-white rounded-xl border border-[var(--ja-border)] p-4">
              <div>
                <span className="font-semibold text-[var(--ja-muted)]">Consejería: </span>
                <span className="text-[var(--ja-ink)]">{response.respondent.consejeriaName || '—'}</span>
              </div>
              <div>
                <span className="font-semibold text-[var(--ja-muted)]">Centro Directivo: </span>
                <span className="text-[var(--ja-ink)]">
                  {response.respondent.customCentroDirectivo || response.respondent.centroDirectivoName || '—'}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[var(--ja-muted)]">Responsable: </span>
                <span className="text-[var(--ja-ink)]">
                  {response.respondent.contactName || '—'} ({response.respondent.contactRole || '—'})
                </span>
              </div>
              <div>
                <span className="font-semibold text-[var(--ja-muted)]">Ámbito: </span>
                <span className="text-[var(--ja-ink)]">
                  {response.respondent.selectedFunds.join(' + ') || '—'}
                </span>
              </div>
            </div>

            {response.alignments.length > 0 && (
              <div className="bg-white rounded-xl border border-[var(--ja-border)] p-4 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide text-[var(--ja-green-900)]">
                  Alineación estratégica ({response.alignments.length} Objetivos Específicos)
                </div>
                <div className="divide-y divide-[var(--ja-border)]">
                  {response.alignments.map((al) => (
                    <div key={al.id} className="py-2 text-xs">
                      <div className="font-semibold text-[var(--ja-ink)]">
                        [{al.fund}] {al.parentLabel} · {al.oeLabel}
                      </div>
                      <div className="text-[var(--ja-muted)] mt-0.5">
                        UE: {al.euStrategies.join(', ') || '—'} | Nac.:{' '}
                        {al.nationalInstruments.join(', ') || '—'} | Reg.:{' '}
                        {al.regionalInstruments.join(', ') || '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {response.actions.length > 0 && (
              <div className="bg-white rounded-xl border border-[var(--ja-border)] p-4 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide text-[var(--ja-green-900)]">
                  Actuaciones revisadas y propuestas ({response.actions.length})
                </div>
                <div className="divide-y divide-[var(--ja-border)]">
                  {response.actions.map((act) => {
                    const fields = getVisibleActionFields(config, act.decision);
                    return (
                      <div key={act.id} className="py-2.5 text-xs space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[var(--ja-green-900)]">[{act.fund}]</span>
                          <span className="font-semibold px-2 py-0.5 rounded bg-[var(--ja-green-50)] text-[var(--ja-green-900)]">
                            {DECISION_LABELS[act.decision]}
                          </span>
                          <span className="text-[var(--ja-muted)]">{act.oeLabel}</span>
                        </div>
                        <div className="font-medium text-[var(--ja-ink)]">
                          {act.decision === 'nueva'
                            ? formatAnswerValue(act.fieldValues['fld-titulo-nueva'])
                            : act.taLabel}
                        </div>
                        <div className="text-[var(--ja-muted)]">
                          {fields
                            .map((f) => {
                              const v = formatAnswerValue(act.fieldValues[f.id]);
                              return v !== '—' ? `${f.label}: ${v}` : null;
                            })
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Campos adicionales de Bloque 4 */}
          {block4Fields.length > 0 && (
            <div className="space-y-4">
              {block4Fields.map((field) => (
                <DynamicFieldRenderer
                  key={field.id}
                  field={field}
                  value={response.block4Answers[field.id]}
                  onChange={(val) => onUpdateBlock4Answer(field.id, val)}
                  showError={showValidationErrors && isFieldMissing(field, response.block4Answers[field.id])}
                />
              ))}
            </div>
          )}

          {/* Confirmación y trazabilidad */}
          <div className="rounded-2xl border border-[var(--ja-green-200)] bg-[var(--ja-green-50)] p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-display font-bold text-[var(--ja-green-900)]">
                  <Fingerprint size={18} weight="bold" />
                  Trazabilidad y formalización definitiva
                </div>
                <p className="text-xs text-[var(--ja-ink)] max-w-2xl">
                  {config.block4.deliveryInstructions}
                </p>
              </div>
              <button
                type="button"
                disabled={isSaving || !checklist.idOk}
                onClick={onConfirmSubmission}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--ja-green-700)] hover:bg-[var(--ja-green-900)] disabled:opacity-50 text-white font-semibold px-5 py-3 text-sm transition shadow-sm shrink-0"
              >
                <PaperPlaneTilt size={17} weight="bold" />
                {response.status === 'borrador'
                  ? 'Confirmar consulta y sellar trazabilidad'
                  : 'Actualizar envío confirmado'}
              </button>
            </div>

            {!checklist.idOk && (
              <p className="text-xs font-medium text-[var(--ja-amber-700)]">
                Complete los datos obligatorios del Bloque 1 (Consejería, Centro Directivo y persona responsable) para
                confirmar el envío definitivo.
              </p>
            )}

            {response.traceCode && (
              <div className="rounded-xl bg-white border border-[var(--ja-green-200)] p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-[var(--ja-muted)] block">Código de trazabilidad</span>
                  <span className="font-mono-code font-bold text-sm text-[var(--ja-green-900)]">
                    {response.traceCode}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--ja-muted)] block">Huella de integridad (SHA-256)</span>
                  <span className="font-mono-code text-[var(--ja-ink)] break-all">
                    {response.contentHash ? `${response.contentHash.slice(0, 24)}...` : 'Pendiente'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[var(--ja-muted)] block">Enlace para retomar</span>
                    <span className="text-[var(--ja-ink)]">Guárdelo para editar o firmar más tarde</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyRecovery}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--ja-border)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--ja-bg)] shrink-0"
                  >
                    <Copy size={14} />
                    {copiedLink ? 'Copiado' : 'Copiar enlace'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Descargas PDF + Excel */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => exportResponseToPdf(response, config)}
              className="rounded-2xl border border-[var(--ja-green-700)] bg-white hover:bg-[var(--ja-green-50)] p-4 text-left transition flex items-center gap-4 shadow-xs"
            >
              <div className="h-11 w-11 rounded-xl bg-[var(--ja-green-100)] text-[var(--ja-green-900)] flex items-center justify-center shrink-0">
                <FilePdf size={24} weight="duotone" />
              </div>
              <div>
                <div className="text-sm font-bold text-[var(--ja-ink)]">
                  Exportar PDF para firma electrónica
                </div>
                <p className="text-xs text-[var(--ja-muted)] mt-0.5">
                  Documento A4 institucional con código de trazabilidad y espacio oficial para Autofirma / Port@firmas.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => exportSingleResponseExcel(response, config)}
              className="rounded-2xl border border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-600)] hover:bg-[var(--ja-green-50)]/50 p-4 text-left transition flex items-center gap-4 shadow-xs"
            >
              <div className="h-11 w-11 rounded-xl bg-[var(--ja-green-100)] text-[var(--ja-green-900)] flex items-center justify-center shrink-0">
                <FileXls size={24} weight="duotone" />
              </div>
              <div>
                <div className="text-sm font-bold text-[var(--ja-ink)]">
                  Exportar Excel estructurado (.xlsx)
                </div>
                <p className="text-xs text-[var(--ja-muted)] mt-0.5">
                  Libro multi-hoja editable diferenciando alineación estratégica y actuaciones FEDER y FSE+.
                </p>
              </div>
            </button>
          </div>

          {/* Subida de PDF firmado electrónicamente */}
          {config.block4.enableSignedPdfUpload && (
            <div className="rounded-2xl border border-[var(--ja-border)] bg-white p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-[var(--ja-ink)]">
                    Entrega del documento PDF firmado electrónicamente
                  </h4>
                  <p className="text-xs text-[var(--ja-muted)] mt-0.5">
                    {config.block4.signatureInstructions}
                  </p>
                </div>
                {response.signedPdf && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ja-green-100)] text-[var(--ja-green-900)] px-3 py-1 text-xs font-bold shrink-0">
                    <CheckCircle size={15} weight="fill" /> Firmada
                  </span>
                )}
              </div>

              {response.signedPdf ? (
                <div className="rounded-xl bg-[var(--ja-green-50)] border border-[var(--ja-green-200)] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-[var(--ja-green-900)]">{response.signedPdf.filename}</div>
                    <div className="text-[var(--ja-muted)]">
                      Registrado el {formatDateEs(response.signedPdf.uploadedAt)} ·{' '}
                      {Math.round(response.signedPdf.sizeBytes / 1024)} KB
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/signed-pdf?traceCode=${encodeURIComponent(response.traceCode)}&editToken=${encodeURIComponent(response.editToken)}`}
                      className="rounded-lg border border-[var(--ja-green-700)] bg-white px-3 py-1.5 font-semibold text-[var(--ja-green-900)] hover:bg-[var(--ja-green-100)]"
                    >
                      Descargar copia subida
                    </a>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-lg border border-[var(--ja-border)] bg-white px-3 py-1.5 font-semibold text-[var(--ja-ink)]"
                    >
                      Reemplazar PDF
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={!response.traceCode || uploadingPdf}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[var(--ja-green-700)] bg-[var(--ja-green-50)]/60 hover:bg-[var(--ja-green-100)]/60 disabled:opacity-50 px-4 py-3 text-xs sm:text-sm font-semibold text-[var(--ja-green-900)] transition"
                  >
                    <UploadSimple size={18} weight="bold" />
                    {uploadingPdf
                      ? 'Subiendo documento firmado...'
                      : 'Adjuntar PDF firmado electrónicamente (.pdf, máx. 4 MB)'}
                  </button>
                  {!response.traceCode && (
                    <span className="text-xs text-[var(--ja-muted)]">
                      Confirme o guarde la consulta primero para habilitar la carga del PDF firmado.
                    </span>
                  )}
                </div>
              )}

              {uploadError && <p className="text-xs font-medium text-[var(--ja-red-700)]">{uploadError}</p>}

              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  void handleFilePick(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onPrev}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--ja-border)] bg-white hover:bg-[var(--ja-bg)] text-[var(--ja-ink)] font-semibold px-4 py-2.5 text-sm transition"
            >
              <ArrowLeft size={16} />
              Anterior: Bloque 3
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
