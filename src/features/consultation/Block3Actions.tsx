import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Copy,
  PencilSimple,
  Plus,
  Sparkle,
  Trash,
  X,
} from '@phosphor-icons/react';
import { DynamicFieldRenderer } from '../../components/DynamicFieldRenderer';
import type {
  ActionDecision,
  ActionProposalEntry,
  ConsultationResponse,
  FieldAnswerValue,
  FormConfig,
  FundType,
} from '../../types/schema';
import {
  DECISION_LABELS,
  formatAnswerValue,
  getVisibleActionFields,
  isFieldMissing,
} from '../../utils/helpers';

interface Block3ActionsProps {
  config: FormConfig;
  response: ConsultationResponse;
  onUpdateActions: (next: ActionProposalEntry[]) => void;
  onPrev: () => void;
  onNext: () => void;
}

const DECISION_ORDER: ActionDecision[] = ['eliminar', 'mantener', 'modificar', 'nueva'];

const DECISION_BADGES: Record<ActionDecision, string> = {
  eliminar: 'sr-badge-red',
  mantener: 'sr-badge-blue',
  modificar: 'sr-badge-amber',
  nueva: 'sr-badge-ok',
};

export const Block3Actions: React.FC<Block3ActionsProps> = ({
  config,
  response,
  onUpdateActions,
  onPrev,
  onNext,
}) => {
  const defaultFund = response.respondent.selectedFunds[0] || 'FEDER';
  const [fund, setFund] = useState<FundType>(defaultFund);
  const [parentId, setParentId] = useState<string>('');
  const [oeId, setOeId] = useState<string>('');
  const [taId, setTaId] = useState<string>('');
  const [decision, setDecision] = useState<ActionDecision>('mantener');
  const [fieldValues, setFieldValues] = useState<Record<string, FieldAnswerValue>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState(false);
  const [filterFund, setFilterFund] = useState<'ALL' | FundType>('ALL');
  const [filterDecision, setFilterDecision] = useState<'ALL' | ActionDecision>('ALL');

  const parentOptions = useMemo(() => {
    if (fund === 'FEDER') {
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
  }, [fund, config.feder, config.fsePlus]);

  const selectedParent = useMemo(
    () => parentOptions.find((p) => p.id === parentId) || parentOptions[0],
    [parentOptions, parentId],
  );

  const selectedOe = useMemo(
    () => selectedParent?.oes.find((o) => o.id === oeId) || selectedParent?.oes[0],
    [selectedParent, oeId],
  );

  const activeTas = useMemo(
    () => (selectedOe?.actionTypes || []).filter((t) => t.active),
    [selectedOe],
  );

  const selectedTa = useMemo(
    () => activeTas.find((t) => t.id === taId) || activeTas[0],
    [activeTas, taId],
  );

  useEffect(() => {
    if (selectedParent && selectedParent.id !== parentId) {
      setParentId(selectedParent.id);
    }
  }, [selectedParent, parentId]);

  useEffect(() => {
    if (selectedOe && selectedOe.id !== oeId) {
      setOeId(selectedOe.id);
    }
  }, [selectedOe, oeId]);

  useEffect(() => {
    if (decision === 'nueva') return;
    if (selectedTa && selectedTa.id !== taId) {
      setTaId(selectedTa.id);
    }
  }, [selectedTa, taId, decision]);

  const visibleFields = useMemo(
    () => getVisibleActionFields(config, decision),
    [config, decision],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const nextDecision = DECISION_ORDER[Number(e.key) - 1];
        if (nextDecision) {
          setDecision(nextDecision);
          if (nextDecision === 'nueva') setTaId('');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const resetComposer = () => {
    setEditingId(null);
    setFieldValues({});
    setFormErrors(false);
  };

  const handleSaveAction = () => {
    if (!selectedParent || !selectedOe) return;

    const missing = visibleFields.some((f) => isFieldMissing(f, fieldValues[f.id]));
    if (missing) {
      setFormErrors(true);
      return;
    }

    const entry: ActionProposalEntry = {
      id: editingId || crypto.randomUUID(),
      fund,
      parentId: selectedParent.id,
      parentLabel: selectedParent.label,
      oeId: selectedOe.id,
      oeLabel: `${selectedOe.code}. ${selectedOe.name}`,
      taId: decision === 'nueva' ? undefined : selectedTa?.id,
      taLabel:
        decision === 'nueva'
          ? 'Nueva actuación propuesta'
          : selectedTa
            ? `${selectedTa.code}. ${selectedTa.name}`
            : undefined,
      decision,
      fieldValues: { ...fieldValues },
      updatedAt: new Date().toISOString(),
    };

    if (editingId) {
      onUpdateActions(response.actions.map((a) => (a.id === editingId ? entry : a)));
    } else {
      onUpdateActions([...response.actions, entry]);
    }
    resetComposer();
  };

  const handleEdit = (item: ActionProposalEntry) => {
    setEditingId(item.id);
    setFund(item.fund);
    setParentId(item.parentId);
    setOeId(item.oeId);
    setTaId(item.taId || '');
    setDecision(item.decision);
    setFieldValues({ ...item.fieldValues });
    setFormErrors(false);
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  const handleDuplicate = (item: ActionProposalEntry) => {
    const clone: ActionProposalEntry = {
      ...item,
      id: crypto.randomUUID(),
      updatedAt: new Date().toISOString(),
    };
    onUpdateActions([...response.actions, clone]);
  };

  const filteredActions = useMemo(() => {
    return response.actions.filter((a) => {
      if (filterFund !== 'ALL' && a.fund !== filterFund) return false;
      if (filterDecision !== 'ALL' && a.decision !== filterDecision) return false;
      return true;
    });
  }, [response.actions, filterFund, filterDecision]);

  return (
    <div className="space-y-8">
      <section className="sr-card p-6 sm:p-8 space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--sr-border)] pb-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-[11px] font-mono-code uppercase tracking-[0.08em] text-[var(--ja-accent)]">
              Bloque 03 · Anexo II (2021-2027)
            </div>
            <h2 className="font-display font-semibold text-2xl sm:text-3xl tracking-[-0.035em] leading-[1.1] text-[var(--sr-ink)]">
              Revisión y propuesta de actuaciones 2028-2034
            </h2>
          </div>
          <span className="text-xs font-mono-code px-2.5 py-1 rounded-[6px] sr-badge-ok shrink-0 tabular-nums">
            {response.actions.length} actuaciones
          </span>
        </div>

        <p className="text-sm sm:text-[15px] text-[var(--sr-ink-secondary)] leading-relaxed max-w-[70ch]">
          {config.block3.introText}
        </p>

        {editingId && (
          <div className="rounded-[10px] px-4 py-3 flex items-center justify-between sr-badge-amber">
            <span className="text-xs sm:text-sm font-medium">
              Editando actuación existente. Al guardar se actualizará en el listado inferior.
            </span>
            <button
              type="button"
              onClick={resetComposer}
              className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
            >
              <X size={14} /> Cancelar
            </button>
          </div>
        )}

        {/* Paso 1: Cascada jerárquica */}
        <div className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
              Paso 01 · Estructura del programa 2021-2027
            </div>
            <div className="flex items-center gap-2">
              {(['FEDER', 'FSE+'] as FundType[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setFund(f);
                    setParentId('');
                    setOeId('');
                    setTaId('');
                  }}
                  className={`sr-chip font-mono-code font-semibold px-3 py-1 text-xs ${
                    fund === f ? 'sr-chip-selected' : ''
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                {fund === 'FEDER' ? 'Objetivo Político (OP)' : 'Prioridad FSE+'}
              </label>
              <select
                className="sr-input text-xs sm:text-sm"
                value={selectedParent?.id || ''}
                onChange={(e) => {
                  setParentId(e.target.value);
                  setOeId('');
                  setTaId('');
                }}
              >
                {parentOptions.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                Objetivo Específico (OE)
              </label>
              <select
                className="sr-input text-xs sm:text-sm"
                value={selectedOe?.id || ''}
                onChange={(e) => {
                  setOeId(e.target.value);
                  setTaId('');
                }}
              >
                {(selectedParent?.oes || []).map((oe) => (
                  <option key={oe.id} value={oe.id}>
                    {oe.code}. {oe.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                Tipo de Actuación (TA)
              </label>
              {decision === 'nueva' ? (
                <div className="rounded-[10px] px-3.5 py-2.5 text-xs font-medium sr-badge-ok">
                  Nueva actuación vinculada directamente al OE {selectedOe?.code}
                </div>
              ) : (
                <select
                  className="sr-input text-xs sm:text-sm"
                  value={selectedTa?.id || ''}
                  onChange={(e) => setTaId(e.target.value)}
                >
                  {activeTas.map((ta) => (
                    <option key={ta.id} value={ta.id}>
                      {ta.code}. {ta.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Paso 2: Decisión 01-04 */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
              Paso 02 · Propuesta para el periodo 2028-2034
            </div>
            <span className="text-[11px] font-mono-code text-[var(--sr-ink-muted)] hidden sm:inline">
              Atajo de teclado: 1 · 2 · 3 · 4
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {DECISION_ORDER.map((decKey, idx) => {
              const info = config.block3.decisionDescriptions[decKey];
              const selected = decision === decKey;
              return (
                <button
                  key={decKey}
                  type="button"
                  onClick={() => {
                    setDecision(decKey);
                    setFormErrors(false);
                    if (decKey === 'nueva') setTaId('');
                  }}
                  className={`rounded-[12px] border p-4 text-left transition flex flex-col justify-between gap-4 ${
                    selected
                      ? 'bg-[var(--sr-btn-bg)] text-[var(--sr-btn-ink)] border-[var(--sr-btn-bg)]'
                      : 'bg-[var(--sr-bg-surface)] text-[var(--sr-ink)] border-[var(--sr-border)] hover:border-[var(--sr-border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-mono-code font-semibold px-2 py-0.5 rounded-[5px] border ${
                        selected
                          ? 'border-current/25 opacity-80'
                          : 'border-[var(--sr-border)] text-[var(--sr-ink-muted)]'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    {selected && <CheckCircle size={17} weight="fill" />}
                  </div>
                  <div>
                    <div className="text-sm font-semibold tracking-[-0.015em]">{info.label}</div>
                    <p
                      className={`text-xs mt-1 leading-snug ${
                        selected ? 'opacity-75' : 'text-[var(--sr-ink-muted)]'
                      }`}
                    >
                      {info.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Paso 3: Campos dinámicos */}
        <div className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2 text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
            <Sparkle size={14} weight="fill" />
            Paso 03 · Información adicional ({DECISION_LABELS[decision]})
          </div>

          {visibleFields.length === 0 ? (
            <p className="text-xs text-[var(--sr-ink-muted)]">
              No hay campos adicionales configurados para esta decisión. Puede añadir la actuación directamente.
            </p>
          ) : (
            <div className="space-y-5">
              {visibleFields.map((field) => (
                <DynamicFieldRenderer
                  key={field.id}
                  field={field}
                  value={fieldValues[field.id]}
                  onChange={(val) => setFieldValues((prev) => ({ ...prev, [field.id]: val }))}
                  showError={formErrors && isFieldMissing(field, fieldValues[field.id])}
                />
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            {editingId && (
              <button type="button" onClick={resetComposer} className="sr-btn-secondary">
                Cancelar
              </button>
            )}
            <button type="button" onClick={handleSaveAction} className="sr-btn-primary-lg">
              <Plus size={16} weight="bold" />
              <span>{editingId ? 'Guardar cambios' : 'Añadir actuación'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Bandeja de actuaciones guardadas */}
      <section className="sr-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-semibold text-lg tracking-[-0.025em] text-[var(--sr-ink)] tabular-nums">
              Actuaciones incluidas ({response.actions.length})
            </h3>
            <p className="text-xs text-[var(--sr-ink-muted)] mt-0.5">
              Revise, edite o duplique las actuaciones antes de pasar al resumen y firma electrónica.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="sr-input w-auto py-1.5 px-3 text-xs"
              value={filterFund}
              onChange={(e) => setFilterFund(e.target.value as 'ALL' | FundType)}
            >
              <option value="ALL">Todos los fondos</option>
              <option value="FEDER">Solo FEDER</option>
              <option value="FSE+">Solo FSE+</option>
            </select>
            <select
              className="sr-input w-auto py-1.5 px-3 text-xs"
              value={filterDecision}
              onChange={(e) => setFilterDecision(e.target.value as 'ALL' | ActionDecision)}
            >
              <option value="ALL">Todas las decisiones</option>
              {DECISION_ORDER.map((d) => (
                <option key={d} value={d}>
                  {DECISION_LABELS[d]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredActions.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[var(--sr-border-strong)] bg-[var(--sr-bg-surface)] p-8 text-center text-sm text-[var(--sr-ink-muted)]">
            Todavía no hay actuaciones registradas con este filtro. Utilice el formulario superior para añadir
            actuaciones FEDER o FSE+.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredActions.map((act) => {
              const fieldsForCard = getVisibleActionFields(config, act.decision);
              return (
                <div
                  key={act.id}
                  className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-mono-code font-semibold px-2 py-0.5 rounded-[5px] border border-[var(--sr-border-strong)] text-[var(--sr-ink)]">
                          {act.fund}
                        </span>
                        <span
                          className={`text-[11px] font-mono-code font-semibold px-2 py-0.5 rounded-[5px] ${DECISION_BADGES[act.decision]}`}
                        >
                          {DECISION_LABELS[act.decision]}
                        </span>
                        <span className="text-xs text-[var(--sr-ink-muted)]">
                          {act.parentLabel} · {act.oeLabel}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[var(--sr-ink)]">
                        {act.decision === 'nueva'
                          ? formatAnswerValue(act.fieldValues['fld-titulo-nueva']) !== '—'
                            ? formatAnswerValue(act.fieldValues['fld-titulo-nueva'])
                            : 'Nueva actuación propuesta'
                          : act.taLabel || 'Actuación'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEdit(act)}
                        className="sr-btn-secondary py-1.5 px-2.5 text-xs"
                      >
                        <PencilSimple size={13} /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(act)}
                        className="sr-btn-secondary py-1.5 px-2.5 text-xs"
                      >
                        <Copy size={13} /> Duplicar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateActions(response.actions.filter((item) => item.id !== act.id))
                        }
                        className="inline-flex items-center justify-center rounded-[7px] p-1.5 transition sr-badge-red"
                        title="Eliminar actuación"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs rounded-[10px] p-3.5 bg-[var(--sr-bg-elevated)] border border-[var(--sr-border)]">
                    {fieldsForCard.map((f) => {
                      const val = formatAnswerValue(act.fieldValues[f.id]);
                      if (val === '—') return null;
                      return (
                        <div key={f.id}>
                          <span className="text-[var(--sr-ink-muted)]">{f.label}: </span>
                          <span className="text-[var(--sr-ink)]">{val}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          <button type="button" onClick={onPrev} className="sr-btn-secondary">
            <ArrowLeft size={15} />
            Anterior: Bloque 2
          </button>
          <button type="button" onClick={onNext} className="sr-btn-primary-lg">
            <span>Continuar al Bloque 4</span>
            <ArrowRight size={17} weight="bold" />
          </button>
        </div>
      </section>
    </div>
  );
};
