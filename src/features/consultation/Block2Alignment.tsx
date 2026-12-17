import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  MagnifyingGlass,
  PlusCircle,
  Trash,
} from '@phosphor-icons/react';
import { DynamicFieldRenderer } from '../../components/DynamicFieldRenderer';
import type {
  ConsultationResponse,
  FieldAnswerValue,
  FormConfig,
  FundType,
  StrategicAlignmentEntry,
} from '../../types/schema';
import { getActiveFieldsForBlock, isFieldMissing } from '../../utils/helpers';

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
  const [strategySearch, setStrategySearch] = useState('');

  const block2Fields = useMemo(() => getActiveFieldsForBlock(config, 'block2'), [config]);

  const strategiesByLevel = useMemo(() => {
    const q = strategySearch.trim().toLowerCase();
    const active = config.block2.strategies
      .filter((s) => s.active && (!q || s.name.toLowerCase().includes(q)))
      .sort((a, b) => a.order - b.order);
    return {
      eu: active.filter((s) => s.level === 'eu'),
      national: active.filter((s) => s.level === 'national'),
      regional: active.filter((s) => s.level === 'regional'),
    };
  }, [config.block2.strategies, strategySearch]);

  const parentGroups = useMemo(() => {
    if (activeFund === 'FEDER') {
      return config.feder
        .filter((op) => op.active)
        .map((op) => ({
          id: op.id,
          label: `${op.code}. ${op.name}`,
          oes: op.specificObjectives.filter((oe) => oe.active),
        }));
    }
    return config.fsePlus
      .filter((pr) => pr.active)
      .map((pr) => ({
        id: pr.id,
        label: `${pr.code}. ${pr.name}`,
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
      euStrategies: [],
      nationalInstruments: [],
      regionalInstruments: [],
      otherInstruments: '',
      notes: '',
    };
    onUpdateAlignments([...response.alignments, created]);
  };

  const toggleStrategyTag = (
    alignmentId: string,
    key: 'euStrategies' | 'nationalInstruments' | 'regionalInstruments',
    name: string,
  ) => {
    onUpdateAlignments(
      response.alignments.map((item) => {
        if (item.id !== alignmentId) return item;
        const list = item[key];
        const nextList = list.includes(name) ? list.filter((x) => x !== name) : [...list, name];
        return { ...item, [key]: nextList };
      }),
    );
  };

  const updateAlignmentText = (
    alignmentId: string,
    key: 'otherInstruments' | 'notes',
    value: string,
  ) => {
    onUpdateAlignments(
      response.alignments.map((item) => (item.id === alignmentId ? { ...item, [key]: value } : item)),
    );
  };

  const fundAlignments = response.alignments.filter((a) => a.fund === activeFund);

  return (
    <div className="space-y-6">
      <section className="ja-card overflow-hidden">
        <div className="ja-band-header px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Compass size={20} weight="bold" />
            <h2 className="font-display font-bold text-base sm:text-lg">
              Bloque 2. Alineación estratégica de las propuestas
            </h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/80 text-[var(--ja-green-900)]">
            {response.alignments.length} OE alineados
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <p className="text-sm text-[var(--ja-ink)] leading-relaxed">{config.block2.introText}</p>

          {/* Selector de Fondo */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ja-border)] pb-4">
            <div className="flex items-center gap-2">
              {(['FEDER', 'FSE+'] as FundType[]).map((fund) => {
                const count = response.alignments.filter((a) => a.fund === fund).length;
                const active = activeFund === fund;
                const inScope = availableFunds.includes(fund);
                return (
                  <button
                    key={fund}
                    type="button"
                    onClick={() => setActiveFund(fund)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                      active
                        ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-700)] text-white shadow-sm'
                        : 'border-[var(--ja-border)] bg-white text-[var(--ja-ink)] hover:border-[var(--ja-green-500)]'
                    }`}
                  >
                    <span>{fund}</span>
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-full ${
                        active ? 'bg-white/20 text-white' : 'bg-[var(--ja-green-100)] text-[var(--ja-green-900)]'
                      }`}
                    >
                      {count}
                    </span>
                    {!inScope && (
                      <span className="text-[10px] opacity-80">(fuera de selección inicial)</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-72">
              <MagnifyingGlass
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ja-muted)]"
              />
              <input
                type="text"
                className="w-full rounded-xl border border-[var(--ja-border)] bg-white pl-9 pr-3 py-2 text-xs sm:text-sm"
                placeholder="Filtrar estrategias o planes..."
                value={strategySearch}
                onChange={(e) => setStrategySearch(e.target.value)}
              />
            </div>
          </div>

          {/* Paso A: Marcar Objetivos Específicos aplicables */}
          <div className="space-y-3">
            <h3 className="text-sm font-display font-bold text-[var(--ja-ink)]">
              1. Seleccione los Objetivos Específicos (OE) de {activeFund} vinculados a su Centro Directivo
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {parentGroups.map((grp) => (
                <div
                  key={grp.id}
                  className="rounded-xl border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-3.5 space-y-2"
                >
                  <div className="text-xs font-bold uppercase tracking-wide text-[var(--ja-green-900)]">
                    {activeFund === 'FEDER' ? `OP ${grp.label}` : `Prioridad ${grp.label}`}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {grp.oes.map((oe) => {
                      const oeLabel = `${oe.code}. ${oe.name}`;
                      const selected = response.alignments.some((a) => a.oeId === oe.id);
                      return (
                        <button
                          key={oe.id}
                          type="button"
                          onClick={() => toggleObjective(grp.id, grp.label, oe.id, oeLabel)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs text-left transition ${
                            selected
                              ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-700)] text-white font-semibold'
                              : 'border-[var(--ja-border)] bg-white text-[var(--ja-ink)] hover:border-[var(--ja-green-500)]'
                          }`}
                        >
                          {selected ? <Check size={13} weight="bold" /> : <PlusCircle size={13} />}
                          <span>{oeLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Paso B: Tarjetas de vinculación por OE seleccionado */}
          <div className="space-y-4 pt-2">
            <h3 className="text-sm font-display font-bold text-[var(--ja-ink)]">
              2. Vincule cada OE seleccionado ({fundAlignments.length}) con estrategias e instrumentos de planificación
            </h3>

            {fundAlignments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--ja-border-strong)] bg-[var(--ja-bg)] p-6 text-center text-sm text-[var(--ja-muted)]">
                Marque uno o más Objetivos Específicos arriba para indicar su alineación con estrategias europeas,
                nacionales y regionales.
              </div>
            ) : (
              <div className="space-y-4">
                {fundAlignments.map((al) => (
                  <div
                    key={al.id}
                    className="rounded-2xl border border-[var(--ja-green-200)] bg-white shadow-xs overflow-hidden"
                  >
                    <div className="bg-[var(--ja-green-50)] px-4 py-3 border-b border-[var(--ja-green-200)] flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ja-green-700)]">
                          {al.fund} · {al.parentLabel}
                        </div>
                        <div className="text-sm font-bold text-[var(--ja-ink)]">{al.oeLabel}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateAlignments(response.alignments.filter((x) => x.id !== al.id))
                        }
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ja-red-700)] hover:bg-[var(--ja-red-50)] transition"
                      >
                        <Trash size={14} />
                        Quitar OE
                      </button>
                    </div>

                    <div className="p-4 sm:p-5 space-y-4">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        {(
                          [
                            {
                              key: 'euStrategies',
                              title: 'Estrategias Comisión Europea',
                              items: strategiesByLevel.eu,
                            },
                            {
                              key: 'nationalInstruments',
                              title: 'Planificación Nacional',
                              items: strategiesByLevel.national,
                            },
                            {
                              key: 'regionalInstruments',
                              title: 'Planificación Regional (Andalucía)',
                              items: strategiesByLevel.regional,
                            },
                          ] as const
                        ).map((col) => (
                          <div key={col.key} className="space-y-2">
                            <div className="text-xs font-bold text-[var(--ja-green-900)] uppercase tracking-wide">
                              {col.title}
                            </div>
                            <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto pr-1">
                              {col.items.map((st) => {
                                const checked = al[col.key].includes(st.name);
                                return (
                                  <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => toggleStrategyTag(al.id, col.key, st.name)}
                                    className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                                      checked
                                        ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-green-900)] font-semibold'
                                        : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-500)] text-[var(--ja-ink)]'
                                    }`}
                                  >
                                    <span
                                      className={`mt-0.5 inline-flex h-4 w-4 items-center justify-center rounded border shrink-0 ${
                                        checked
                                          ? 'bg-[var(--ja-green-700)] border-[var(--ja-green-700)] text-white'
                                          : 'border-[var(--ja-border-strong)] bg-white'
                                      }`}
                                    >
                                      {checked && <Check size={11} weight="bold" />}
                                    </span>
                                    <span>{st.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--ja-border)]">
                        <div>
                          <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                            Otros instrumentos o estrategias no listados
                          </label>
                          <input
                            type="text"
                            className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-xs sm:text-sm"
                            placeholder="Especifique otros planes vigentes o en desarrollo..."
                            value={al.otherInstruments || ''}
                            onChange={(e) =>
                              updateAlignmentText(al.id, 'otherInstruments', e.target.value)
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                            Notas sobre la vinculación estratégica
                          </label>
                          <input
                            type="text"
                            className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-xs sm:text-sm"
                            placeholder="Breve explicación de la contribución al marco estratégico..."
                            value={al.notes || ''}
                            onChange={(e) => updateAlignmentText(al.id, 'notes', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {block2Fields.length > 0 && (
            <div className="pt-4 border-t border-[var(--ja-border)] space-y-4">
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

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onPrev}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--ja-border)] bg-white hover:bg-[var(--ja-bg)] text-[var(--ja-ink)] font-semibold px-4 py-2.5 text-sm transition"
            >
              <ArrowLeft size={16} />
              Anterior: Bloque 1
            </button>
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--ja-green-700)] hover:bg-[var(--ja-green-900)] text-white font-semibold px-5 py-2.5 text-sm transition shadow-sm"
            >
              Continuar al Bloque 3: Revisión y propuestas
              <ArrowRight size={17} weight="bold" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
