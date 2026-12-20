import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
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
    <div className="space-y-8">
      <section className="sr-card p-6 sm:p-8 space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--sr-border)] pb-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-[11px] font-mono-code uppercase tracking-[0.08em] text-[var(--ja-accent)]">
              Bloque 02 · Vinculación estratégica
            </div>
            <h2 className="font-display font-semibold text-2xl sm:text-3xl tracking-[-0.035em] leading-[1.1] text-[var(--sr-ink)]">
              Alineación estratégica de las propuestas
            </h2>
          </div>
          <span className="text-xs font-mono-code px-2.5 py-1 rounded-[6px] sr-badge-ok shrink-0 tabular-nums">
            {response.alignments.length} OE alineados
          </span>
        </div>

        <p className="text-sm sm:text-[15px] text-[var(--sr-ink-secondary)] leading-relaxed max-w-[70ch]">
          {config.block2.introText}
        </p>

        {/* Selector de Fondo + buscador */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sr-border)] pb-5">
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
                  className={`sr-chip px-4 py-2 font-mono-code font-semibold ${
                    active ? 'sr-chip-selected' : ''
                  }`}
                >
                  <span>{fund}</span>
                  <span className="opacity-70 tabular-nums">({count})</span>
                  {!inScope && <span className="text-[10px] opacity-65 font-sans">opcional</span>}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-80">
            <MagnifyingGlass
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sr-ink-muted)]"
            />
            <input
              type="text"
              className="sr-input pl-9"
              placeholder="Filtrar estrategias o planes..."
              value={strategySearch}
              onChange={(e) => setStrategySearch(e.target.value)}
            />
          </div>
        </div>

        {/* Paso 1: Objetivos Específicos */}
        <div className="space-y-4">
          <h3 className="font-display font-semibold text-base tracking-[-0.02em] text-[var(--sr-ink)]">
            1. Seleccione los Objetivos Específicos de {activeFund}
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {parentGroups.map((grp) => (
              <div
                key={grp.id}
                className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 space-y-3"
              >
                <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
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
                        className={`sr-chip text-xs text-left ${selected ? 'sr-chip-selected' : ''}`}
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

        {/* Paso 2: Vinculación por OE */}
        <div className="space-y-4 pt-2">
          <h3 className="font-display font-semibold text-base tracking-[-0.02em] text-[var(--sr-ink)]">
            2. Vincule cada OE seleccionado ({fundAlignments.length}) con estrategias e instrumentos
          </h3>

          {fundAlignments.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[var(--sr-border-strong)] bg-[var(--sr-bg-surface)] p-8 text-center text-sm text-[var(--sr-ink-muted)]">
              Marque uno o más Objetivos Específicos arriba para vincular estrategias europeas,
              nacionales y regionales.
            </div>
          ) : (
            <div className="space-y-4">
              {fundAlignments.map((al) => (
                <div
                  key={al.id}
                  className="rounded-[14px] border border-[var(--sr-border-strong)] bg-[var(--sr-bg-surface)] overflow-hidden"
                >
                  <div className="px-5 py-3.5 border-b border-[var(--sr-border)] flex items-center justify-between gap-3 bg-[var(--sr-bg-elevated)]">
                    <div>
                      <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
                        {al.fund} · {al.parentLabel}
                      </div>
                      <div className="text-sm font-semibold text-[var(--sr-ink)] mt-0.5">{al.oeLabel}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAlignments(response.alignments.filter((x) => x.id !== al.id))
                      }
                      className="inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1.5 text-xs font-medium transition sr-badge-red"
                    >
                      <Trash size={14} />
                      Quitar
                    </button>
                  </div>

                  <div className="p-5 space-y-5">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                      {(
                        [
                          {
                            key: 'euStrategies',
                            title: 'Comisión Europea',
                            items: strategiesByLevel.eu,
                          },
                          {
                            key: 'nationalInstruments',
                            title: 'Planificación Nacional',
                            items: strategiesByLevel.national,
                          },
                          {
                            key: 'regionalInstruments',
                            title: 'Planificación Regional',
                            items: strategiesByLevel.regional,
                          },
                        ] as const
                      ).map((col) => (
                        <div key={col.key} className="space-y-2.5">
                          <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
                            {col.title}
                          </div>
                          <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto pr-1">
                            {col.items.map((st) => {
                              const checked = al[col.key].includes(st.name);
                              return (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() => toggleStrategyTag(al.id, col.key, st.name)}
                                  className={`flex items-start gap-2.5 rounded-[8px] border px-3 py-2 text-left text-xs transition ${
                                    checked
                                      ? 'border-[var(--sr-ink)] bg-[var(--sr-btn-sec-bg-hover)] text-[var(--sr-ink)] font-medium'
                                      : 'border-[var(--sr-border)] bg-[var(--sr-bg-input)] text-[var(--sr-ink-secondary)] hover:border-[var(--sr-border-strong)] hover:text-[var(--sr-ink)]'
                                  }`}
                                >
                                  <span
                                    className={`mt-0.5 inline-flex h-4 w-4 items-center justify-center rounded-[4px] border shrink-0 ${
                                      checked
                                        ? 'bg-[var(--sr-btn-bg)] border-[var(--sr-btn-bg)] text-[var(--sr-btn-ink)]'
                                        : 'border-[var(--sr-border-input)] bg-transparent'
                                    }`}
                                  >
                                    {checked && <Check size={10} weight="bold" />}
                                  </span>
                                  <span className="leading-snug">{st.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-4 border-t border-[var(--sr-border)]">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                          Otros instrumentos o estrategias no listados
                        </label>
                        <input
                          type="text"
                          className="sr-input text-xs sm:text-sm"
                          placeholder="Especifique otros planes vigentes o en desarrollo..."
                          value={al.otherInstruments || ''}
                          onChange={(e) =>
                            updateAlignmentText(al.id, 'otherInstruments', e.target.value)
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                          Notas sobre la vinculación estratégica
                        </label>
                        <input
                          type="text"
                          className="sr-input text-xs sm:text-sm"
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
          <div className="pt-5 border-t border-[var(--sr-border)] space-y-5">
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          <button type="button" onClick={onPrev} className="sr-btn-secondary">
            <ArrowLeft size={15} />
            Anterior: Bloque 1
          </button>
          <button type="button" onClick={onNext} className="sr-btn-primary-lg">
            <span>Continuar al Bloque 3</span>
            <ArrowRight size={17} weight="bold" />
          </button>
        </div>
      </section>
    </div>
  );
};
