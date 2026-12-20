import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle,
  Copy,
  FilePdf,
  FileXls,
  Fingerprint,
  PaperPlaneTilt,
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
    <div className="space-y-8">
      <section className="sr-card p-6 sm:p-8 space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--sr-border)] pb-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-[11px] font-mono-code uppercase tracking-[0.08em] text-[var(--ja-accent)]">
              Bloque 04 · Revisión y formalización
            </div>
            <h2 className="font-display font-semibold text-2xl sm:text-3xl tracking-[-0.035em] leading-[1.1] text-[var(--sr-ink)]">
              Resumen final y firma de la consulta
            </h2>
          </div>
          <span
            className={`text-xs font-mono-code px-2.5 py-1 rounded-[6px] shrink-0 ${
              response.status === 'firmada'
                ? 'sr-badge-ok'
                : response.status === 'enviada'
                  ? 'sr-badge-blue'
                  : 'sr-badge-amber'
            }`}
          >
            {response.status === 'firmada'
              ? 'FIRMADA'
              : response.status === 'enviada'
                ? 'CONFIRMADA'
                : 'EN REVISIÓN'}
          </span>
        </div>

        <p className="text-sm sm:text-[15px] text-[var(--sr-ink-secondary)] leading-relaxed max-w-[70ch]">
          {config.block4.introText}
        </p>

        {/* Checklist de 3 tarjetas */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              block: 1 as const,
              code: '01',
              title: 'Identificación',
              ok: checklist.idOk,
              detail: response.respondent.consejeriaName || 'Faltan datos obligatorios',
            },
            {
              block: 2 as const,
              code: '02',
              title: 'Alineación estratégica',
              ok: checklist.alignOk,
              detail: `${response.alignments.length} OE vinculados`,
            },
            {
              block: 3 as const,
              code: '03',
              title: 'Actuaciones 2028-2034',
              ok: checklist.actionsOk,
              detail: `${federActions.length} FEDER · ${fseActions.length} FSE+`,
            },
          ].map((item) => (
            <button
              key={item.block}
              type="button"
              onClick={() => onGoToBlock(item.block)}
              className={`rounded-[12px] p-4 text-left transition ${
                item.ok ? 'sr-badge-ok' : 'sr-badge-amber'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono-code">
                <span>
                  {item.code} · {item.title.toUpperCase()}
                </span>
                {item.ok ? <CheckCircle size={16} weight="fill" /> : <WarningCircle size={16} weight="fill" />}
              </div>
              <p className="text-xs mt-2 truncate text-[var(--sr-ink)]">{item.detail}</p>
              <span className="text-[11px] underline underline-offset-4 mt-2 inline-block opacity-80">
                Revisar bloque
              </span>
            </button>
          ))}
        </div>

        {/* Vista consolidada */}
        <div className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-5 space-y-5">
          <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
            Vista consolidada de respuestas
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-elevated)] p-4">
            <div>
              <span className="text-[var(--sr-ink-muted)]">Consejería: </span>
              <span className="text-[var(--sr-ink)] font-medium">{response.respondent.consejeriaName || '—'}</span>
            </div>
            <div>
              <span className="text-[var(--sr-ink-muted)]">Centro Directivo: </span>
              <span className="text-[var(--sr-ink)] font-medium">
                {response.respondent.customCentroDirectivo || response.respondent.centroDirectivoName || '—'}
              </span>
            </div>
            <div>
              <span className="text-[var(--sr-ink-muted)]">Responsable: </span>
              <span className="text-[var(--sr-ink)]">
                {response.respondent.contactName || '—'} ({response.respondent.contactRole || '—'})
              </span>
            </div>
            <div>
              <span className="text-[var(--sr-ink-muted)]">Ámbito: </span>
              <span className="text-[var(--sr-ink)] font-mono-code">
                {response.respondent.selectedFunds.join(' + ') || '—'}
              </span>
            </div>
          </div>

          {response.alignments.length > 0 && (
            <div className="rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-elevated)] p-4 space-y-2.5">
              <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
                Alineación estratégica ({response.alignments.length})
              </div>
              <div className="divide-y divide-[var(--sr-border)]">
                {response.alignments.map((al) => (
                  <div key={al.id} className="py-2.5 text-xs">
                    <div className="font-medium text-[var(--sr-ink)]">
                      [{al.fund}] {al.parentLabel} · {al.oeLabel}
                    </div>
                    <div className="text-[var(--sr-ink-muted)] mt-1">
                      UE: {al.euStrategies.join(', ') || '—'} | Nac.: {al.nationalInstruments.join(', ') || '—'} |
                      Reg.: {al.regionalInstruments.join(', ') || '—'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {response.actions.length > 0 && (
            <div className="rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-elevated)] p-4 space-y-2.5">
              <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
                Actuaciones revisadas y propuestas ({response.actions.length})
              </div>
              <div className="divide-y divide-[var(--sr-border)]">
                {response.actions.map((act) => {
                  const fields = getVisibleActionFields(config, act.decision);
                  return (
                    <div key={act.id} className="py-2.5 text-xs space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-code font-semibold text-[var(--sr-ink)]">[{act.fund}]</span>
                        <span className="font-mono-code text-[11px] px-2 py-0.5 rounded-[5px] sr-badge-ok">
                          {DECISION_LABELS[act.decision]}
                        </span>
                        <span className="text-[var(--sr-ink-muted)]">{act.oeLabel}</span>
                      </div>
                      <div className="font-medium text-[var(--sr-ink)]">
                        {act.decision === 'nueva'
                          ? formatAnswerValue(act.fieldValues['fld-titulo-nueva'])
                          : act.taLabel}
                      </div>
                      <div className="text-[var(--sr-ink-muted)]">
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

        {/* Campos adicionales Bloque 4 */}
        {block4Fields.length > 0 && (
          <div className="space-y-5">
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
        <div className="rounded-[12px] border border-[var(--sr-border-strong)] bg-[var(--sr-bg-surface)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--sr-ink)]">
                <Fingerprint size={18} className="text-[var(--ja-accent)]" />
                Trazabilidad y formalización definitiva
              </div>
              <p className="text-xs text-[var(--sr-ink-muted)] max-w-2xl leading-relaxed">
                {config.block4.deliveryInstructions}
              </p>
            </div>
            <button
              type="button"
              disabled={isSaving || !checklist.idOk}
              onClick={onConfirmSubmission}
              className="sr-btn-primary-lg shrink-0"
            >
              <PaperPlaneTilt size={16} weight="bold" />
              <span>
                {response.status === 'borrador' ? 'Confirmar y sellar' : 'Actualizar envío'}
              </span>
            </button>
          </div>

          {!checklist.idOk && (
            <p className="text-xs" style={{ color: 'var(--sr-amber-ink)' }}>
              Complete los datos obligatorios del Bloque 1 para confirmar el envío definitivo.
            </p>
          )}

          {response.traceCode && (
            <div className="rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-elevated)] p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[var(--sr-ink-muted)] block">Código de trazabilidad</span>
                <span className="font-mono-code font-semibold text-sm text-[var(--ja-accent)]">
                  {response.traceCode}
                </span>
              </div>
              <div>
                <span className="text-[var(--sr-ink-muted)] block">Huella SHA-256</span>
                <span className="font-mono-code text-[var(--sr-ink)] break-all">
                  {response.contentHash ? `${response.contentHash.slice(0, 24)}...` : 'Pendiente'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[var(--sr-ink-muted)] block">Enlace personal</span>
                  <span className="text-[var(--sr-ink-secondary)]">Retomar o firmar luego</span>
                </div>
                <button type="button" onClick={handleCopyRecovery} className="sr-btn-secondary py-1.5 px-2.5 text-xs shrink-0">
                  <Copy size={13} />
                  {copiedLink ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Descargas PDF + Excel */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => exportResponseToPdf(response, config)}
            className="rounded-[12px] border border-[var(--sr-border-strong)] bg-[var(--sr-bg-surface)] hover:bg-[var(--sr-bg-elevated)] p-5 text-left transition flex items-center gap-4"
          >
            <div className="h-11 w-11 rounded-[9px] border border-[var(--sr-border)] bg-[var(--sr-bg-elevated)] text-[var(--sr-ink)] flex items-center justify-center shrink-0">
              <FilePdf size={22} />
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--sr-ink)]">
                Exportar PDF para firma electrónica
              </div>
              <p className="text-xs text-[var(--sr-ink-muted)] mt-1 leading-relaxed">
                Documento A4 oficial con trazabilidad y espacio para Autofirma / Port@firmas.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => exportSingleResponseExcel(response, config)}
            className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] hover:border-[var(--sr-border-strong)] hover:bg-[var(--sr-bg-elevated)] p-5 text-left transition flex items-center gap-4"
          >
            <div className="h-11 w-11 rounded-[9px] border border-[var(--sr-border)] bg-[var(--sr-bg-elevated)] text-[var(--sr-ink)] flex items-center justify-center shrink-0">
              <FileXls size={22} />
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--sr-ink)]">
                Exportar Excel estructurado (.xlsx)
              </div>
              <p className="text-xs text-[var(--sr-ink-muted)] mt-1 leading-relaxed">
                Libro multi-hoja editable diferenciando alineación y actuaciones FEDER y FSE+.
              </p>
            </div>
          </button>
        </div>

        {/* Subida PDF firmado */}
        {config.block4.enableSignedPdfUpload && (
          <div className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-[var(--sr-ink)]">
                  Entrega del PDF firmado electrónicamente
                </h4>
                <p className="text-xs text-[var(--sr-ink-muted)] mt-1 leading-relaxed">
                  {config.block4.signatureInstructions}
                </p>
              </div>
              {response.signedPdf && (
                <span className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-xs font-mono-code shrink-0 sr-badge-ok">
                  <CheckCircle size={13} weight="fill" /> FIRMADA
                </span>
              )}
            </div>

            {response.signedPdf ? (
              <div className="rounded-[10px] border border-[var(--ja-accent-border)] bg-[var(--ja-accent-soft)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-[var(--sr-ink)]">{response.signedPdf.filename}</div>
                  <div className="text-[var(--sr-ink-muted)] tabular-nums mt-0.5">
                    Registrado el {formatDateEs(response.signedPdf.uploadedAt)} ·{' '}
                    {Math.round(response.signedPdf.sizeBytes / 1024)} KB
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/api/signed-pdf?traceCode=${encodeURIComponent(response.traceCode)}&editToken=${encodeURIComponent(response.editToken)}`}
                    className="sr-btn-primary"
                  >
                    Descargar copia
                  </a>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="sr-btn-secondary"
                  >
                    Reemplazar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!response.traceCode || uploadingPdf}
                  onClick={() => fileInputRef.current?.click()}
                  className="sr-chip py-2.5 px-4"
                >
                  <UploadSimple size={16} weight="bold" />
                  {uploadingPdf ? 'Subiendo documento...' : 'Adjuntar PDF firmado (.pdf, máx. 4 MB)'}
                </button>
                {!response.traceCode && (
                  <span className="text-xs text-[var(--sr-ink-muted)]">
                    Confirme primero la consulta para habilitar la carga del PDF firmado.
                  </span>
                )}
              </div>
            )}

            {uploadError && (
              <p className="text-xs" style={{ color: 'var(--sr-red-ink)' }}>
                {uploadError}
              </p>
            )}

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
          <button type="button" onClick={onPrev} className="sr-btn-secondary">
            <ArrowLeft size={15} />
            Anterior: Bloque 3
          </button>
        </div>
      </section>
    </div>
  );
};
