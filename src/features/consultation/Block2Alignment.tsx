import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Plus,
  Trash,
} from '@phosphor-icons/react';
import { DynamicFieldRenderer } from '../../components/DynamicFieldRenderer';
import type {
  ConsultationResponse,
  FieldAnswerValue,
  FormConfig,
  FundType,
  InstrumentStatus,
  RegionalInstrumentEntry,
  StrategicAlignmentEntry,
  StrategicChallengeEntry,
} from '../../types/schema';
import {
  createEmptyChallenge,
  getActiveFieldsForBlock,
  getAlignmentChallenges,
  INSTRUMENT_STATUS_OPTIONS,
  isFieldMissing,
} from '../../utils/helpers';

interface Block2AlignmentProps {
  config: FormConfig;
  response: ConsultationResponse;
  onUpdateAlignments: (next: StrategicAlignmentEntry[]) => void;
  onUpdateBlock2Answer: (fieldId: string, val: FieldAnswerValue) => void;
  onPrev: () => void;
  onNext: () => void;
  showValidationErrors: boolean;
}

export const Block2Alignment: React.FC<Block2AlignmentProps> = ({
  config,
  response,
  onUpdateAlignments,
  onUpdateBlock2Answer,
  onPrev,
  onNext,
  showValidationErrors,
}) => {
  const availableFunds = response.respondent.selectedFunds.length
    ? response.respondent.selectedFunds
    : (['FEDER', 'FSE+'] as FundType[]);

  const [activeFund, setActiveFund] = useState<FundType>(availableFunds[0]);

  useEffect(() => {
    if (!availableFunds.includes(activeFund)) {
      setActiveFund(availableFunds[0]);
    }
  }, [availableFunds, activeFund]);

  const block2Fields = useMemo(() => getActiveFieldsForBlock(config, 'block2'), [config]);

  const parentGroups = useMemo(() => {
    if (activeFund === 'FEDER') {
      return config.feder
        .filter((op) => op.active)
        .map((op) => ({
          id: op.id,
          label: `OP ${op.code}. ${op.name}`,
          rawLabel: `${op.code}. ${op.name}`,
          oes: op.specificObjectives.filter((oe) => oe.active),
        }));
    }
    return config.fsePlus
      .filter((pr) => pr.active)
      .map((pr) => ({
        id: pr.id,
        label: `Prioridad ${pr.code}. ${pr.name}`,
        rawLabel: `${pr.code}. ${pr.name}`,
        oes: pr.specificObjectives.filter((oe) => oe.active),
      }));
  }, [activeFund, config.feder, config.fsePlus]);

  const toggleObjective = (parentId: string, parentLabel: string, oeId: string, oeLabel: string) => {
    const existing = response.alignments.find((a) => a.oeId === oeId);
    if (existing) {
      onUpdateAlignments(response.alignments.filter((a) => a.oeId !== oeId));
      return;
    }
    const created: StrategicAlignmentEntry = {
      id: crypto.randomUUID(),
      fund: activeFund,
      parentId,
      parentLabel,
      oeId,
      oeLabel,
      challenges: [createEmptyChallenge()],
    };
    onUpdateAlignments([...response.alignments, created]);
  };

  const updateChallenges = (
    alignmentId: string,
    updater: (prev: StrategicChallengeEntry[]) => StrategicChallengeEntry[],
  ) => {
    onUpdateAlignments(
      response.alignments.map((item) => {
        if (item.id !== alignmentId) return item;
        const current = getAlignmentChallenges(item);
        return { ...item, challenges: updater(current) };
      }),
    );
  };

  const addChallenge = (alignmentId: string) => {
    updateChallenges(alignmentId, (prev) => [...prev, createEmptyChallenge()]);
  };

  const removeChallenge = (alignmentId: string, challengeId: string) => {
    updateChallenges(alignmentId, (prev) => prev.filter((ch) => ch.id !== challengeId));
  };

  const updateChallengeDesc = (alignmentId: string, challengeId: string, description: string) => {
    updateChallenges(alignmentId, (prev) =>
      prev.map((ch) => (ch.id === challengeId ? { ...ch, description } : ch)),
    );
  };

  const addInstrument = (alignmentId: string, challengeId: string) => {
    const nextInst: RegionalInstrumentEntry = {
      id: crypto.randomUUID(),
      name: '',
      status: 'vigente',
    };
    updateChallenges(alignmentId, (prev) =>
      prev.map((ch) =>
        ch.id === challengeId ? { ...ch, instruments: [...ch.instruments, nextInst] } : ch,
      ),
    );
  };

  const updateInstrument = (
    alignmentId: string,
    challengeId: string,
    instrumentId: string,
    patch: Partial<RegionalInstrumentEntry>,
  ) => {
    updateChallenges(alignmentId, (prev) =>
      prev.map((ch) =>
        ch.id === challengeId
          ? {
              ...ch,
              instruments: ch.instruments.map((inst) =>
                inst.id === instrumentId ? { ...inst, ...patch } : inst,
              ),
            }
          : ch,
      ),
    );
  };

  const removeInstrument = (alignmentId: string, challengeId: string, instrumentId: string) => {
    updateChallenges(alignmentId, (prev) =>
      prev.map((ch) =>
        ch.id === challengeId
          ? { ...ch, instruments: ch.instruments.filter((inst) => inst.id !== instrumentId) }
          : ch,
      ),
    );
  };

  const fundAlignments = response.alignments.filter((a) => a.fund === activeFund);
  const totalChallenges = response.alignments.reduce(
    (sum, al) => sum + getAlignmentChallenges(al).length,
    0,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[var(--ja-border)]">
        <div className="space-y-1.5 max-w-3xl">
          <h1 className="font-display font-bold text-2xl sm:text-[26px] text-[var(--ja-ink)]">
            2. Alineación estratégica y retos 2028-2034
          </h1>
          <p className="text-[14.5px] text-[var(--ja-secondary)] leading-relaxed">
            {config.block2.introText}
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-[5px] ja-badge-green shrink-0 tabular-nums">
          {response.alignments.length} OE · {totalChallenges} {totalChallenges === 1 ? 'reto' : 'retos'}
        </span>
      </div>

      {/* Nota explícita 2021-2027 (referencia) vs retos 2028-2034 */}
      <div className="rounded-[8px] border border-[var(--ja-green-200)] bg-[var(--ja-green-50)] px-4 py-3 flex items-start gap-3 text-[13.5px] text-[var(--ja-green-900)]">
        <Info size={18} weight="fill" className="text-[var(--ja-green-700)] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Importante:</strong> los Objetivos Específicos que se muestran a continuación
          corresponden al <strong>marco 2021-2027 únicamente como referencia</strong>. Los{' '}
          <strong>retos</strong> que se solicitan deben plantearse para el nuevo periodo{' '}
          <strong>2028-2034</strong> y vincularse con los instrumentos de planificación andaluces
          que los recogen.
        </p>
      </div>

      <section className="ja-panel p-6 sm:p-7 space-y-6">
        {/* Selector de programa */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ja-border)] pb-4">
          <div className="flex items-center gap-2" role="tablist">
            {(['FEDER', 'FSE+'] as FundType[]).map((fund) => {
              const count = response.alignments.filter((a) => a.fund === fund).length;
              const active = activeFund === fund;
              const inScope = availableFunds.includes(fund);
              return (
                <button
                  key={fund}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFund(fund)}
                  className={`inline-flex items-center gap-2 rounded-[6px] border px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                      : 'bg-white text-[var(--ja-secondary)] border-[var(--ja-border-input)] hover:border-[var(--ja-green-700)]'
                  }`}
                >
                  <span>Programa {fund}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#edf1ee] text-[var(--ja-ink)]'
                    }`}
                  >
                    {count}
                  </span>
                  {!inScope && (
                    <span className="text-[11px] opacity-75 font-normal">(no marcado en paso 1)</span>
                  )}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-[var(--ja-muted)]">
            {activeFund === 'FEDER'
              ? 'Estructura de referencia 2021-2027: Objetivo Político → Objetivo Específico'
              : 'Estructura de referencia 2021-2027: Prioridad → Objetivo Específico (OP 4 fijo)'}
          </span>
        </div>

        {/* Paso 2A: Selección de OE (referencia 2021-2027) */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-[16px] text-[var(--ja-ink)]">
              2A. Seleccione los Objetivos Específicos de {activeFund} (referencia 2021-2027) que
              aplican a su Consejería
            </h2>
            <p className="text-[13px] text-[var(--ja-secondary)] bg-[var(--ja-surface-alt)] border-l-2 border-[var(--ja-green-200)] px-3 py-1.5 rounded-r-[4px]">
              Marque cada objetivo de referencia en el que su Consejería identifica retos para
              2028-2034. Por cada objetivo marcado se abrirá una ficha en el apartado 2B.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {parentGroups.map((group) => (
              <div
                key={group.id}
                className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 space-y-2.5"
              >
                <div className="text-[13px] font-bold text-[var(--ja-green-900)]">
                  {group.label}
                </div>
                <div className="space-y-1.5">
                  {group.oes.map((oe) => {
                    const oeLabel = `${oe.code}. ${oe.name}`;
                    const selected = response.alignments.some((a) => a.oeId === oe.id);
                    return (
                      <button
                        key={oe.id}
                        type="button"
                        onClick={() => toggleObjective(group.id, group.rawLabel, oe.id, oeLabel)}
                        className={`w-full flex items-start gap-2.5 rounded-[6px] border px-3 py-2 text-left text-[13.5px] transition ${
                          selected
                            ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-ink)] font-semibold'
                            : 'border-[var(--ja-border)] bg-white text-[var(--ja-secondary)] hover:border-[var(--ja-border-strong)]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 inline-flex h-4 w-4 items-center justify-center rounded-[4px] border shrink-0 ${
                            selected
                              ? 'bg-[var(--ja-green-700)] border-[var(--ja-green-700)] text-white'
                              : 'border-[#9aa8a0] bg-white'
                          }`}
                        >
                          {selected && <Check size={11} weight="bold" />}
                        </span>
                        <span className="leading-snug">{oeLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Paso 2B: Retos 2028-2034 e Instrumentos andaluces por cada OE marcado */}
        <div className="pt-4 border-t border-[var(--ja-border)] space-y-4">
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-[16px] text-[var(--ja-ink)]">
              2B. Retos 2028-2034 e instrumentos andaluces vinculados ({fundAlignments.length})
            </h2>
            <p className="text-[13px] text-[var(--ja-secondary)] bg-[var(--ja-surface-alt)] border-l-2 border-[var(--ja-green-200)] px-3 py-1.5 rounded-r-[4px]">
              Por cada objetivo marcado, redacte uno o varios <strong>retos para 2028-2034</strong>{' '}
              e indique en texto libre los <strong>instrumentos de planificación andaluces</strong>{' '}
              que recogen cada reto junto con su estado actual (Vigente, En elaboración o Con
              aprobación prevista).
            </p>
          </div>

          {fundAlignments.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-[var(--ja-border-strong)] bg-[var(--ja-surface-alt)] p-6 text-center text-[14px] text-[var(--ja-muted)]">
              Aún no ha seleccionado ningún Objetivo Específico de {activeFund}. Marque uno o más en
              el apartado <strong>2A</strong> de arriba para empezar.
            </div>
          ) : (
            <div className="space-y-5">
              {fundAlignments.map((al) => {
                const challenges = getAlignmentChallenges(al);
                return (
                  <div
                    key={al.id}
                    className="rounded-[8px] border border-[var(--ja-border)] border-l-4 border-l-[var(--ja-green-700)] bg-white overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-[var(--ja-border)] bg-[var(--ja-green-50)]">
                      <div className="text-xs font-semibold text-[var(--ja-green-900)]">
                        {al.fund} · Ref. 2021-2027 · {al.parentLabel}
                      </div>
                      <div className="text-[15px] font-bold text-[var(--ja-ink)]">{al.oeLabel}</div>
                    </div>

                    <div className="p-4 sm:p-5 space-y-4">
                      {challenges.length === 0 ? (
                        <p className="text-sm text-[var(--ja-muted)]">
                          No hay retos añadidos todavía para este objetivo. Pulse el botón inferior
                          para añadir el primero.
                        </p>
                      ) : (
                        challenges.map((ch, chIdx) => (
                          <div
                            key={ch.id}
                            className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 space-y-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13px] font-bold text-[var(--ja-green-900)]">
                                Reto {chIdx + 1} (periodo 2028-2034)
                              </span>
                              {challenges.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeChallenge(al.id, ch.id)}
                                  className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-semibold ja-badge-red hover:opacity-90"
                                >
                                  <Trash size={13} />
                                  Quitar reto
                                </button>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <label className="block text-[14px] font-bold text-[var(--ja-ink)]">
                                Descripción del reto para 2028-2034
                              </label>
                              <textarea
                                rows={2}
                                className="ja-input bg-white text-sm resize-y"
                                placeholder="Describa el reto estratégico que aborda su Consejería para el periodo 2028-2034..."
                                value={ch.description}
                                onChange={(e) =>
                                  updateChallengeDesc(al.id, ch.id, e.target.value)
                                }
                              />
                            </div>

                            {/* Instrumentos andaluces vinculados explícitamente a este reto */}
                            <div className="space-y-2.5 pt-2 border-t border-[var(--ja-border)]/80">
                              <div className="space-y-1">
                                <div className="text-[13.5px] font-bold text-[var(--ja-ink)]">
                                  Instrumentos andaluces que recogen este reto
                                </div>
                                <p className="text-[12.5px] text-[var(--ja-muted)]">
                                  Escriba el nombre de cada plan, estrategia o instrumento autonómico
                                  (texto libre) e indique su estado. Puede añadir tantos como necesite.
                                </p>
                              </div>

                              <div className="space-y-2">
                                {ch.instruments.map((inst, instIdx) => (
                                  <div
                                    key={inst.id}
                                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                                  >
                                    <input
                                      type="text"
                                      className="sm:col-span-7 ja-input bg-white py-2 text-sm"
                                      placeholder={`Instrumento andaluz ${instIdx + 1} (ej. Plan Estratégico...)`}
                                      value={inst.name}
                                      onChange={(e) =>
                                        updateInstrument(al.id, ch.id, inst.id, {
                                          name: e.target.value,
                                        })
                                      }
                                    />
                                    <select
                                      className="sm:col-span-4 ja-input bg-white py-2 text-sm"
                                      aria-label="Estado del instrumento"
                                      value={inst.status}
                                      onChange={(e) =>
                                        updateInstrument(al.id, ch.id, inst.id, {
                                          status: e.target.value as InstrumentStatus,
                                        })
                                      }
                                    >
                                      {INSTRUMENT_STATUS_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>
                                    <div className="sm:col-span-1 flex justify-end">
                                      <button
                                        type="button"
                                        disabled={ch.instruments.length <= 1}
                                        onClick={() => removeInstrument(al.id, ch.id, inst.id)}
                                        className="p-2 rounded-[6px] ja-badge-red disabled:opacity-30"
                                        title="Quitar instrumento"
                                      >
                                        <Trash size={14} />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <button
                                type="button"
                                onClick={() => addInstrument(al.id, ch.id)}
                                className="ja-btn-secondary py-1.5 px-3 text-xs"
                              >
                                <Plus size={14} weight="bold" />
                                Añadir instrumento andaluz
                              </button>
                            </div>
                          </div>
                        ))
                      )}

                      <div className="flex justify-start">
                        <button
                          type="button"
                          onClick={() => addChallenge(al.id)}
                          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--ja-green-700)] bg-[var(--ja-green-50)] hover:bg-[var(--ja-green-100)] text-[var(--ja-green-900)] px-3.5 py-2 text-xs font-bold transition"
                        >
                          <Plus size={14} weight="bold" />
                          Añadir otro reto a este objetivo
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Preguntas adicionales del Bloque 2 configuradas por Admin */}
        {block2Fields.length > 0 && (
          <div className="pt-4 border-t border-[var(--ja-border)] space-y-5">
            {block2Fields.map((field) => (
              <DynamicFieldRenderer
                key={field.id}
                field={field}
                value={response.block2Answers[field.id]}
                onChange={(val) => onUpdateBlock2Answer(field.id, val)}
                showError={showValidationErrors && isFieldMissing(field, response.block2Answers[field.id])}
              />
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--ja-border)]">
          <button type="button" onClick={onPrev} className="ja-btn-secondary">
            <ArrowLeft size={16} />
            Volver al paso 1
          </button>
          <button type="button" onClick={onNext} className="ja-btn-primary">
            Continuar al paso 3: Actuaciones
            <ArrowRight size={17} weight="bold" />
          </button>
        </div>
      </section>
    </div>
  );
};
