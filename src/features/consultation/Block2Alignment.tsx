import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MagnifyingGlass,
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

  useEffect(() => {
    if (!availableFunds.includes(activeFund)) {
      setActiveFund(availableFunds[0]);
    }
  }, [availableFunds, activeFund]);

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[var(--ja-border)]">
        <div className="space-y-1 max-w-3xl">
          <h1 className="font-display font-bold text-2xl sm:text-[26px] text-[var(--ja-ink)]">
            2. Alineación estratégica de sus propuestas
          </h1>
          <p className="text-[15px] text-[var(--ja-secondary)] leading-relaxed">
            Primero marque los Objetivos Específicos (OE) donde trabaja su Centro Directivo; debajo aparecerá una
            ficha por objetivo para elegir las estrategias europeas, nacionales y andaluzas relacionadas.
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-[5px] ja-badge-green shrink-0 tabular-nums">
          {response.alignments.length} OE seleccionados
        </span>
      </div>

      <section className="ja-panel p-6 sm:p-7 space-y-6">
        {/* Selector de programa y buscador */}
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
                    className={`text-xs px-1.5 py-0.5 rounded tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#edf1ee] text-[var(--ja-secondary)]'
                    }`}
                  >
                    {count}
                  </span>
                  {!inScope && <span className="text-[11px] opacity-75 font-normal">(no marcado en paso 1)</span>}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <MagnifyingGlass
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ja-muted)] pointer-events-none"
            />
            <input
              type="text"
              className="ja-input py-2 text-sm"
              style={{ paddingLeft: '2.25rem' }}
              placeholder="Buscar estrategia o plan..."
              value={strategySearch}
              onChange={(e) => setStrategySearch(e.target.value)}
            />
          </div>
        </div>

        {/* Paso 2A: Selección de OE con checkboxes claros */}
        <div className="space-y-3">
          <div>
            <h2 className="font-display font-bold text-[16px] text-[var(--ja-ink)]">
              2A. Marque los Objetivos Específicos de {activeFund} que aplican a su órgano
            </h2>
            <p className="text-[13px] text-[var(--ja-muted)] mt-0.5">
              Puede seleccionar tantos objetivos como correspondan a sus líneas de trabajo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {parentGroups.map((grp) => (
              <div
                key={grp.id}
                className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 space-y-2.5"
              >
                <div className="text-[13px] font-bold text-[var(--ja-green-900)]">
                  {activeFund === 'FEDER' ? `OP ${grp.label}` : `Prioridad ${grp.label}`}
                </div>
                <div className="space-y-1.5">
                  {grp.oes.map((oe) => {
                    const oeLabel = `${oe.code}. ${oe.name}`;
                    const selected = response.alignments.some((a) => a.oeId === oe.id);
                    return (
                      <button
                        key={oe.id}
                        type="button"
                        onClick={() => toggleObjective(grp.id, grp.label, oe.id, oeLabel)}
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

        {/* Paso 2B: Vinculación estratégica por cada OE marcado */}
        <div className="pt-4 border-t border-[var(--ja-border)] space-y-4">
          <div>
            <h2 className="font-display font-bold text-[16px] text-[var(--ja-ink)]">
              2B. Indique la vinculación estratégica de cada objetivo ({fundAlignments.length})
            </h2>
            <p className="text-[13px] text-[var(--ja-muted)] mt-0.5">
              Marque las estrategias europeas, nacionales y regionales con las que se alinean las propuestas de cada objetivo.
            </p>
          </div>

          {fundAlignments.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-[var(--ja-border-strong)] bg-[var(--ja-surface-alt)] p-6 text-center text-[14px] text-[var(--ja-muted)]">
              Aún no ha seleccionado ningún Objetivo Específico de {activeFund}. Marque uno o más en el apartado <strong>2A</strong> de arriba para empezar.
            </div>
          ) : (
            <div className="space-y-4">
              {fundAlignments.map((al) => (
                <div
                  key={al.id}
                  className="rounded-[8px] border border-[var(--ja-border)] border-l-4 border-l-[var(--ja-green-700)] bg-white overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[var(--ja-border)] bg-[var(--ja-green-50)] flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-[var(--ja-green-900)]">
                        {al.fund} · {al.parentLabel}
                      </div>
                      <div className="text-[15px] font-bold text-[var(--ja-ink)]">{al.oeLabel}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAlignments(response.alignments.filter((x) => x.id !== al.id))
                      }
                      className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-xs font-semibold ja-badge-red hover:opacity-90"
                    >
                      <Trash size={14} />
                      Quitar
                    </button>
                  </div>

                  <div className="p-4 sm:p-5 space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      {(
                        [
                          { key: 'euStrategies', title: 'Comisión Europea', items: strategiesByLevel.eu },
                          { key: 'nationalInstruments', title: 'Planificación nacional', items: strategiesByLevel.national },
                          { key: 'regionalInstruments', title: 'Planificación en Andalucía', items: strategiesByLevel.regional },
                        ] as const
                      ).map((col) => (
                        <div key={col.key} className="space-y-2">
                          <div className="text-[13px] font-bold text-[var(--ja-ink)] border-b border-[var(--ja-border)] pb-1">
                            {col.title}
                          </div>
                          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                            {col.items.map((st) => {
                              const checked = al[col.key].includes(st.name);
                              return (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() => toggleStrategyTag(al.id, col.key, st.name)}
                                  className={`w-full flex items-start gap-2 rounded-[5px] border px-2.5 py-2 text-left text-[13px] transition ${
                                    checked
                                      ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-ink)] font-semibold'
                                      : 'border-[var(--ja-border)] bg-white text-[var(--ja-secondary)] hover:border-[var(--ja-border-strong)]'
                                  }`}
                                >
                                  <span
                                    className={`mt-0.5 inline-flex h-4 w-4 items-center justify-center rounded-[3px] border shrink-0 ${
                                      checked
                                        ? 'bg-[var(--ja-green-700)] border-[var(--ja-green-700)] text-white'
                                        : 'border-[#9aa8a0] bg-white'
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

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-3 border-t border-[var(--ja-border)]">
                      <div className="space-y-1">
                        <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">
                          Otros instrumentos o planes <span className="font-normal text-[var(--ja-muted)]">(opcional)</span>
                        </label>
                        <input
                          type="text"
                          className="ja-input text-sm"
                          placeholder="Indique otros planes vigentes o en desarrollo"
                          value={al.otherInstruments || ''}
                          onChange={(e) =>
                            updateAlignmentText(al.id, 'otherInstruments', e.target.value)
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">
                          Observaciones de alineación <span className="font-normal text-[var(--ja-muted)]">(opcional)</span>
                        </label>
                        <input
                          type="text"
                          className="ja-input text-sm"
                          placeholder="Breve nota sobre la vinculación estratégica"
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
