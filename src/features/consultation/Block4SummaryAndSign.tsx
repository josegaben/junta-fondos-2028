import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle,
  Copy,
  FilePdf,
  PaperPlaneTilt,
  PencilSimple,
  Trash,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import { DynamicFieldRenderer } from '../../components/DynamicFieldRenderer';
import type {
  ActionProposalEntry,
  ConsultationResponse,
  FieldAnswerValue,
  FormConfig,
  StrategicAlignmentEntry,
} from '../../types/schema';
import { exportResponseToPdf } from '../../utils/exportPdf';
import {
  buildRecoveryUrl,
  formatAnswerValue,
  formatDateEs,
  formatFieldAnswer,
  getActiveFieldsForBlock,
  getAlignmentChallenges,
  getDecisionLabel,
  getInstrumentStatusLabel,
  getVisibleActionFields,
  isFieldMissing,
} from '../../utils/helpers';

interface Block4SummaryAndSignProps {
  config: FormConfig;
  response: ConsultationResponse;
  onUpdateAlignments: (next: StrategicAlignmentEntry[]) => void;
  onUpdateActions: (next: ActionProposalEntry[]) => void;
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
  onUpdateAlignments,
  onUpdateActions,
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

  const totalChallenges = useMemo(
    () =>
      response.alignments.reduce((sum, al) => sum + getAlignmentChallenges(al).length, 0),
    [response.alignments],
  );

  const checklist = useMemo(() => {
    const idOk =
      Boolean(response.respondent.consejeriaId) &&
      Boolean(response.respondent.contactName.trim()) &&
      Boolean(response.respondent.contactRole.trim()) &&
      Boolean(response.respondent.contactEmail.trim()) &&
      !block1Fields.some((f) => isFieldMissing(f, response.block1Answers[f.id]));

    const alignOk =
      response.alignments.length > 0 &&
      totalChallenges > 0 &&
      !block2Fields.some((f) => isFieldMissing(f, response.block2Answers[f.id]));

    const actionsOk = response.actions.length > 0;
    const block4Ok = !block4Fields.some((f) => isFieldMissing(f, response.block4Answers[f.id]));

    return { idOk, alignOk, actionsOk, block4Ok };
  }, [response, block1Fields, block2Fields, block4Fields, totalChallenges]);

  const recoveryUrl = useMemo(
    () => buildRecoveryUrl(response.traceCode, response.editToken),
    [response.traceCode, response.editToken],
  );

  const handleCopyRecovery = async () => {
    if (!recoveryUrl) return;
    await navigator.clipboard.writeText(recoveryUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleRemoveChallenge = (alignmentId: string, challengeId: string) => {
    const next = response.alignments
      .map((al) => {
        if (al.id !== alignmentId) return al;
        const remaining = getAlignmentChallenges(al).filter((ch) => ch.id !== challengeId);
        return { ...al, challenges: remaining };
      })
      .filter((al) => getAlignmentChallenges(al).length > 0);
    onUpdateAlignments(next);
  };

  const handleRemoveAction = (actionId: string) => {
    onUpdateActions(response.actions.filter((a) => a.id !== actionId));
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[var(--ja-border)]">
        <div className="space-y-1 max-w-3xl">
          <h1 className="font-display font-bold text-2xl sm:text-[26px] text-[var(--ja-ink)]">
            4. Resumen final y firma de la consulta
          </h1>
          <p className="text-[15px] text-[var(--ja-secondary)] leading-relaxed">
            Compruebe todas las respuestas juntas antes de confirmar. Puede corregir o quitar
            cualquier reto o actuación. Al confirmar se generará y descargará automáticamente el PDF
            oficial.
          </p>
        </div>
        <span
          className={`text-xs font-semibold px-2.5 py-1 rounded-[5px] shrink-0 ${
            response.status === 'firmada'
              ? 'ja-badge-green'
              : response.status === 'enviada'
                ? 'ja-badge-blue'
                : 'ja-badge-amber'
          }`}
        >
          {response.status === 'firmada'
            ? 'Firmada electrónicamente'
            : response.status === 'enviada'
              ? 'Confirmada · Lista para firma'
              : 'Borrador en revisión'}
        </span>
      </div>

      {/* Checklist de revisión */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            block: 1 as const,
            title: '1. Identificación',
            ok: checklist.idOk,
            detail: response.respondent.consejeriaName || 'Faltan datos obligatorios',
          },
          {
            block: 2 as const,
            title: '2. Alineación y retos',
            ok: checklist.alignOk,
            detail: `${response.alignments.length} OE · ${totalChallenges} retos 2028-2034`,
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
            className={`rounded-[8px] border p-4 text-left transition ${
              item.ok
                ? 'border-[var(--ja-green-200)] bg-[var(--ja-green-50)] hover:border-[var(--ja-green-700)]'
                : 'border-[var(--ja-amber-border)] bg-[var(--ja-amber-bg)] hover:border-[var(--ja-amber-ink)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-sm font-bold text-[var(--ja-ink)]">
              <span>{item.title}</span>
              {item.ok ? (
                <CheckCircle size={18} weight="fill" className="text-[var(--ja-green-700)]" />
              ) : (
                <WarningCircle size={18} weight="fill" className="text-[var(--ja-amber-ink)]" />
              )}
            </div>
            <p className="text-[13px] text-[var(--ja-secondary)] mt-1 truncate">{item.detail}</p>
            <span className="text-xs font-semibold text-[var(--ja-green-700)] underline mt-1.5 inline-block">
              Corregir este paso
            </span>
          </button>
        ))}
      </div>

      {/* Ficha resumen consolidada con corrección y borrado directo */}
      <section className="ja-panel p-6 sm:p-7 space-y-6">
        <div className="ja-band px-4 py-2.5 rounded-r-[6px]">
          <h2 className="font-display font-bold text-[15px]">
            Resumen consolidado de todas sus respuestas
          </h2>
        </div>

        {/* Bloque 1 */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--ja-green-900)]">
              1. Identificación de la Consejería y contacto
            </h3>
            <button
              type="button"
              onClick={() => onGoToBlock(1)}
              className="ja-btn-secondary py-1 px-2.5 text-xs"
            >
              <PencilSimple size={13} /> Corregir
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13.5px] rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4">
            <div>
              <span className="font-semibold text-[var(--ja-secondary)]">Consejería: </span>
              <span className="text-[var(--ja-ink)] font-semibold">
                {response.respondent.consejeriaName || '—'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-[var(--ja-secondary)]">Programas: </span>
              <span className="text-[var(--ja-ink)] font-semibold">
                {response.respondent.selectedFunds.join(' y ') || '—'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-[var(--ja-secondary)]">Persona de contacto: </span>
              <span className="text-[var(--ja-ink)]">
                {response.respondent.contactName || '—'} ({response.respondent.contactRole || '—'})
              </span>
            </div>
            <div>
              <span className="font-semibold text-[var(--ja-secondary)]">Correo / Teléfono: </span>
              <span className="text-[var(--ja-ink)]">
                {response.respondent.contactEmail || '—'}
                {response.respondent.contactPhone ? ` · ${response.respondent.contactPhone}` : ''}
              </span>
            </div>
            {block1Fields.map((f) => (
              <div key={f.id} className="md:col-span-2">
                <span className="font-semibold text-[var(--ja-secondary)]">{f.label}: </span>
                <span className="text-[var(--ja-ink)]">
                  {formatFieldAnswer(f, response.block1Answers[f.id])}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bloque 2: Retos e instrumentos andaluces */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--ja-green-900)]">
              2. Alineación estratégica y retos 2028-2034 ({totalChallenges})
            </h3>
            <button
              type="button"
              onClick={() => onGoToBlock(2)}
              className="ja-btn-secondary py-1 px-2.5 text-xs"
            >
              <PencilSimple size={13} /> Corregir o añadir
            </button>
          </div>
          {response.alignments.length === 0 ? (
            <p className="text-[13.5px] text-[var(--ja-muted)]">
              No se han registrado retos en el paso 2.
            </p>
          ) : (
            <div className="space-y-3">
              {response.alignments.map((al) => {
                const challenges = getAlignmentChallenges(al);
                return (
                  <div
                    key={al.id}
                    className="rounded-[8px] border border-[var(--ja-border)] bg-white overflow-hidden"
                  >
                    <div className="px-4 py-2.5 bg-[var(--ja-green-50)] border-b border-[var(--ja-border)] text-[13px] font-bold text-[var(--ja-green-900)]">
                      [{al.fund}] Ref. 2021-2027 · {al.parentLabel} · {al.oeLabel}
                    </div>
                    <div className="divide-y divide-[var(--ja-border)]">
                      {challenges.length === 0 ? (
                        <div className="p-3.5 text-xs text-[var(--ja-muted)]">
                          Sin retos descritos para este objetivo.
                        </div>
                      ) : (
                        challenges.map((ch, idx) => (
                          <div
                            key={ch.id}
                            className="p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-[13.5px]"
                          >
                            <div className="space-y-1.5 min-w-0">
                              <div className="font-semibold text-[var(--ja-ink)]">
                                Reto {idx + 1}: {ch.description || '—'}
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {ch.instruments.filter((i) => i.name.trim()).length === 0 ? (
                                  <span className="text-xs text-[var(--ja-muted)]">
                                    Sin instrumentos andaluces indicados
                                  </span>
                                ) : (
                                  ch.instruments
                                    .filter((i) => i.name.trim())
                                    .map((inst) => (
                                      <span
                                        key={inst.id}
                                        className="inline-flex items-center gap-1.5 rounded-[5px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] px-2.5 py-1 text-xs"
                                      >
                                        <span className="font-medium text-[var(--ja-ink)]">
                                          {inst.name}
                                        </span>
                                        <span className="font-semibold text-[var(--ja-green-900)]">
                                          · {getInstrumentStatusLabel(inst.status)}
                                        </span>
                                      </span>
                                    ))
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onGoToBlock(2)}
                                className="ja-btn-secondary py-1 px-2 text-xs"
                              >
                                <PencilSimple size={12} /> Corregir
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveChallenge(al.id, ch.id)}
                                className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-semibold ja-badge-red hover:opacity-90"
                                title="Quitar este reto"
                              >
                                <Trash size={12} /> Quitar
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {block2Fields.length > 0 && (
            <div className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-3.5 space-y-1.5 text-[13px]">
              {block2Fields.map((f) => (
                <div key={f.id}>
                  <span className="font-semibold text-[var(--ja-secondary)]">{f.label}: </span>
                  <span className="text-[var(--ja-ink)]">
                    {formatFieldAnswer(f, response.block2Answers[f.id])}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bloque 3: Actuaciones */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--ja-green-900)]">
              3. Actuaciones revisadas y propuestas ({response.actions.length})
            </h3>
            <button
              type="button"
              onClick={() => onGoToBlock(3)}
              className="ja-btn-secondary py-1 px-2.5 text-xs"
            >
              <PencilSimple size={13} /> Corregir o añadir
            </button>
          </div>
          {response.actions.length === 0 ? (
            <p className="text-[13.5px] text-[var(--ja-muted)]">
              No se han añadido actuaciones en el paso 3.
            </p>
          ) : (
            <div className="divide-y divide-[var(--ja-border)] border border-[var(--ja-border)] rounded-[8px]">
              {response.actions.map((act) => {
                const fields = getVisibleActionFields(config, act.decision);
                return (
                  <div
                    key={act.id}
                    className="p-3.5 text-[13.5px] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-[#edf1ee] text-[var(--ja-ink)]">
                          {act.fund}
                        </span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded ja-badge-green">
                          {getDecisionLabel(config, act.decision)}
                        </span>
                        <span className="text-xs text-[var(--ja-muted)]">
                          {act.parentLabel} · {act.oeLabel}
                        </span>
                      </div>
                      <div className="font-semibold text-[var(--ja-ink)]">
                        {act.decision === 'nueva'
                          ? formatAnswerValue(act.fieldValues['fld-titulo-nueva']) !== '—'
                            ? `Nueva actuación: ${formatAnswerValue(act.fieldValues['fld-titulo-nueva'])}`
                            : 'Nueva actuación'
                          : act.taLabel}
                      </div>
                      <div className="text-[13px] text-[var(--ja-secondary)]">
                        {fields
                          .map((f) => {
                            const v = formatFieldAnswer(f, act.fieldValues[f.id]);
                            return v !== '—' ? `${f.label}: ${v}` : null;
                          })
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onGoToBlock(3)}
                        className="ja-btn-secondary py-1 px-2 text-xs"
                      >
                        <PencilSimple size={12} /> Corregir
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveAction(act.id)}
                        className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-semibold ja-badge-red hover:opacity-90"
                        title="Quitar actuación"
                      >
                        <Trash size={12} /> Quitar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bloque 4 campos adicionales */}
        {block4Fields.length > 0 && (
          <div className="pt-4 border-t border-[var(--ja-border)] space-y-4">
            {block4Fields.map((field) => (
              <DynamicFieldRenderer
                key={field.id}
                field={field}
                value={response.block4Answers[field.id]}
                onChange={(val) => onUpdateBlock4Answer(field.id, val)}
                showError={
                  showValidationErrors && isFieldMissing(field, response.block4Answers[field.id])
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Cierre guiado en 3 pasos claros */}
      <section className="ja-panel p-6 sm:p-7 space-y-5">
        <h2 className="font-display font-bold text-lg text-[var(--ja-ink)]">
          Finalización y firma electrónica
        </h2>

        {/* Paso 1: Confirmar -> genera y descarga automáticamente el PDF */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[8px] border border-[var(--ja-green-200)] bg-[var(--ja-green-50)] p-4 sm:p-5">
          <div className="flex gap-3.5">
            <span className="h-7 w-7 rounded-full bg-[var(--ja-green-700)] text-white text-sm font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <div className="space-y-1">
              <div className="text-[15px] font-bold text-[var(--ja-ink)]">
                Confirmar consulta y descargar PDF oficial
              </div>
              <p className="text-[13px] text-[var(--ja-secondary)]">
                {config.block4.deliveryInstructions}
              </p>
              {!checklist.idOk && (
                <p className="text-[13px] font-semibold" style={{ color: 'var(--ja-amber-ink)' }}>
                  Complete primero los datos obligatorios del paso 1 (Consejería y contacto).
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={isSaving || !checklist.idOk}
            onClick={onConfirmSubmission}
            className="ja-btn-primary shrink-0"
          >
            <PaperPlaneTilt size={16} weight="bold" />
            {response.status === 'borrador'
              ? 'Confirmar y descargar PDF'
              : 'Actualizar y descargar PDF'}
          </button>
        </div>

        {response.traceCode && (
          <div className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-[13px]">
            <div>
              <span className="text-[var(--ja-muted)] block text-xs">Código de trazabilidad</span>
              <span className="font-mono-code font-semibold text-sm text-[var(--ja-green-900)]">
                {response.traceCode}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[var(--ja-muted)] block text-xs">Huella SHA-256</span>
              <span
                className="font-mono-code text-xs text-[var(--ja-ink)] block truncate"
                title={response.contentHash || ''}
              >
                {response.contentHash ? `${response.contentHash.slice(0, 24)}...` : 'Pendiente'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[var(--ja-muted)] block text-xs">Enlace para retomar</span>
                <span className="text-[var(--ja-secondary)]">Incluido también en el PDF</span>
              </div>
              <button
                type="button"
                onClick={handleCopyRecovery}
                className="ja-btn-secondary py-1.5 px-2.5 text-xs shrink-0"
              >
                <Copy size={13} />
                {copiedLink ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>
        )}

        {/* Paso 2: Re-descargar PDF si hace falta */}
        <div className="rounded-[8px] border border-[var(--ja-border)] p-4 sm:p-5 space-y-3">
          <div className="flex gap-3.5 items-start">
            <span className="h-7 w-7 rounded-full bg-[#e6ece8] text-[var(--ja-green-900)] text-sm font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <div>
              <div className="text-[15px] font-bold text-[var(--ja-ink)]">
                Documento PDF oficial para firma de la Viceconsejería
              </div>
              <p className="text-[13px] text-[var(--ja-secondary)]">
                Se descarga automáticamente al confirmar. También puede descargarlo de nuevo desde
                aquí en cualquier momento.
              </p>
            </div>
          </div>

          <div className="sm:pl-10">
            <button
              type="button"
              onClick={() => exportResponseToPdf(response, config)}
              className="w-full rounded-[8px] border border-[var(--ja-green-700)] bg-white hover:bg-[var(--ja-green-50)] p-3.5 text-left transition flex items-center gap-3.5"
            >
              <FilePdf size={28} weight="duotone" className="text-[var(--ja-green-700)] shrink-0" />
              <div>
                <div className="text-[14px] font-bold text-[var(--ja-ink)]">
                  Descargar PDF para firma electrónica
                </div>
                <div className="text-xs text-[var(--ja-muted)]">
                  Con código, huella, enlace de recuperación y diligencia de Viceconsejería
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Paso 3: Subir PDF firmado (se mantiene según NO CAMBIAR TODAVÍA) */}
        {config.block4.enableSignedPdfUpload && (
          <div className="rounded-[8px] border border-[var(--ja-border)] p-4 sm:p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex gap-3.5">
                <span className="h-7 w-7 rounded-full bg-[#e6ece8] text-[var(--ja-green-900)] text-sm font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <div>
                  <div className="text-[15px] font-bold text-[var(--ja-ink)]">
                    Adjunte el PDF firmado electrónicamente
                  </div>
                  <p className="text-[13px] text-[var(--ja-secondary)] mt-0.5">
                    {config.block4.signatureInstructions}
                  </p>
                </div>
              </div>
              {response.signedPdf && (
                <span className="inline-flex items-center gap-1 rounded-[5px] px-2.5 py-1 text-xs font-bold shrink-0 ja-badge-green">
                  <CheckCircle size={14} weight="fill" /> Firmada
                </span>
              )}
            </div>

            <div className="sm:pl-10">
              {response.signedPdf ? (
                <div className="rounded-[6px] border border-[var(--ja-green-200)] bg-[var(--ja-green-50)] p-3.5 flex flex-wrap items-center justify-between gap-3 text-[13px]">
                  <div>
                    <div className="font-bold text-[var(--ja-ink)]">
                      {response.signedPdf.filename}
                    </div>
                    <div className="text-xs text-[var(--ja-muted)] tabular-nums">
                      Subido el {formatDateEs(response.signedPdf.uploadedAt)} ·{' '}
                      {Math.round(response.signedPdf.sizeBytes / 1024)} KB
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/signed-pdf?traceCode=${encodeURIComponent(response.traceCode)}&editToken=${encodeURIComponent(response.editToken)}`}
                      className="ja-btn-primary py-1.5 px-3 text-xs"
                    >
                      Descargar copia
                    </a>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="ja-btn-secondary py-1.5 px-3 text-xs"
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
                    className="ja-btn-secondary border-dashed border-[var(--ja-green-700)] text-[var(--ja-green-900)]"
                  >
                    <UploadSimple size={16} weight="bold" />
                    {uploadingPdf ? 'Subiendo archivo…' : 'Seleccionar PDF firmado (máx. 4 MB)'}
                  </button>
                  {!response.traceCode && (
                    <span className="text-xs text-[var(--ja-muted)]">
                      Pulse primero <strong>Confirmar y descargar PDF</strong> en el paso 1.
                    </span>
                  )}
                </div>
              )}

              {uploadError && (
                <p className="text-[13px] font-medium mt-2" style={{ color: 'var(--ja-red-ink)' }}>
                  {uploadError}
                </p>
              )}
            </div>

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
          <button type="button" onClick={onPrev} className="ja-btn-secondary">
            <ArrowLeft size={16} />
            Volver al paso 3
          </button>
        </div>
      </section>
    </div>
  );
};
