import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  PencilSimple,
  Plus,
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
  formatAnswerValue,
  formatFieldAnswer,
  getDecisionLabel,
  getVisibleActionFields,
  isFieldMissing,
  NEW_ACTION_TA_VALUE,
} from '../../utils/helpers';

interface Block3ActionsProps {
  config: FormConfig;
  response: ConsultationResponse;
  onUpdateActions: (next: ActionProposalEntry[]) => void;
  onPrev: () => void;
  onNext: () => void;
}

const DECISION_ORDER: ActionDecision[] = ['mantener', 'modificar', 'nueva', 'eliminar'];

const DECISION_BADGES: Record<ActionDecision, string> = {
  eliminar: 'ja-badge-red',
  mantener: 'ja-badge-blue',
  modificar: 'ja-badge-amber',
  nueva: 'ja-badge-green',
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

  useEffect(() => {
    const selected = response.respondent.selectedFunds;
    if (selected.length > 0 && !selected.includes(fund)) {
      setFund(selected[0]);
    }
  }, [response.respondent.selectedFunds, fund]);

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
    () => (taId === NEW_ACTION_TA_VALUE ? undefined : activeTas.find((t) => t.id === taId) || activeTas[0]),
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
    if (decision === 'nueva') {
      if (taId !== NEW_ACTION_TA_VALUE) setTaId(NEW_ACTION_TA_VALUE);
      return;
    }
    if (taId === NEW_ACTION_TA_VALUE || !activeTas.some((t) => t.id === taId)) {
      if (activeTas[0] && activeTas[0].id !== taId) {
        setTaId(activeTas[0].id);
      }
    }
  }, [activeTas, taId, decision]);

  const visibleFields = useMemo(
    () => getVisibleActionFields(config, decision),
    [config, decision],
  );

  const resetComposer = () => {
    setEditingId(null);
    setFieldValues({});
    setFormErrors(false);
  };

  const handleTaSelect = (value: string) => {
    setTaId(value);
    setFormErrors(false);
    if (value === NEW_ACTION_TA_VALUE) {
      setDecision('nueva');
    } else if (decision === 'nueva') {
      setDecision('mantener');
    }
  };

  const handleDecisionSelect = (decKey: ActionDecision) => {
    setDecision(decKey);
    setFormErrors(false);
    if (decKey === 'nueva') {
      setTaId(NEW_ACTION_TA_VALUE);
    } else if (taId === NEW_ACTION_TA_VALUE) {
      setTaId(activeTas[0]?.id || '');
    }
  };

  const handleSaveAction = () => {
    if (!selectedParent || !selectedOe) return;

    const missing = visibleFields.some((f) => isFieldMissing(f, fieldValues[f.id]));
    if (missing) {
      setFormErrors(true);
      return;
    }

    const isNueva = decision === 'nueva' || taId === NEW_ACTION_TA_VALUE;
    const entry: ActionProposalEntry = {
      id: editingId || crypto.randomUUID(),
      fund,
      parentId: selectedParent.id,
      parentLabel: selectedParent.label,
      oeId: selectedOe.id,
      oeLabel: `${selectedOe.code}. ${selectedOe.name}`,
      taId: isNueva ? undefined : selectedTa?.id,
      taLabel: isNueva
        ? 'Nueva actuación'
        : selectedTa
          ? `${selectedTa.code}. ${selectedTa.name}`
          : undefined,
      decision: isNueva ? 'nueva' : decision,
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
    setDecision(item.decision);
    setTaId(item.decision === 'nueva' ? NEW_ACTION_TA_VALUE : item.taId || '');
    setFieldValues({ ...item.fieldValues });
    setFormErrors(false);
    window.scrollTo({ top: 140, behavior: 'smooth' });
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[var(--ja-border)]">
        <div className="space-y-1 max-w-3xl">
          <h1 className="font-display font-bold text-2xl sm:text-[26px] text-[var(--ja-ink)]">
            3. Revisión y propuesta de actuaciones 2028-2034
          </h1>
          <p className="text-[15px] text-[var(--ja-secondary)] leading-relaxed">
            Seleccione los niveles del programa vigente 2021-2027 e indique para cada tipo de
            actuación (o seleccionando «Nueva actuación») su propuesta e importe estimado para
            2028-2034.
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-[5px] ja-badge-green shrink-0 tabular-nums">
          {response.actions.length} actuaciones añadidas
        </span>
      </div>

      {/* Formulario guiado A -> B -> C */}
      <section className="ja-panel p-6 sm:p-7 space-y-6">
        {editingId && (
          <div className="rounded-[8px] px-4 py-3 flex items-center justify-between ja-badge-amber">
            <span className="text-sm font-medium">
              Está editando una actuación ya guardada. Pulse <strong>Guardar cambios</strong> para
              actualizarla.
            </span>
            <button
              type="button"
              onClick={resetComposer}
              className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
            >
              <X size={14} /> Cancelar
            </button>
          </div>
        )}

        {/* A: Selección jerárquica */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-[16px] text-[var(--ja-ink)]">
                A. Elija el programa y la línea de actuación (programa vigente 2021-2027)
              </h2>
              <p className="text-[12.5px] text-[var(--ja-muted)]">
                {fund === 'FEDER'
                  ? 'FEDER: Objetivo político → Objetivo específico → Tipo de actuación.'
                  : 'FSE+: Prioridad → Objetivo específico → Tipo de actuación (el Objetivo político 4 es fijo en FSE+).'}
              </p>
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
                    setTaId(decision === 'nueva' ? NEW_ACTION_TA_VALUE : '');
                  }}
                  className={`rounded-[6px] border px-3.5 py-1.5 text-sm font-semibold transition ${
                    fund === f
                      ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                      : 'bg-white text-[var(--ja-secondary)] border-[var(--ja-border-input)] hover:border-[var(--ja-green-700)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end">
            <div className="space-y-1.5">
              <label className="block text-[13.5px] font-bold text-[var(--ja-ink)]">
                {fund === 'FEDER' ? 'Objetivo político' : 'Prioridad'}
              </label>
              <select
                className="ja-input text-sm"
                value={selectedParent?.id || ''}
                onChange={(e) => {
                  setParentId(e.target.value);
                  setOeId('');
                  setTaId(decision === 'nueva' ? NEW_ACTION_TA_VALUE : '');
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
              <label className="block text-[13.5px] font-bold text-[var(--ja-ink)]">
                Objetivo específico
              </label>
              <select
                className="ja-input text-sm"
                value={selectedOe?.id || ''}
                onChange={(e) => {
                  setOeId(e.target.value);
                  setTaId(decision === 'nueva' ? NEW_ACTION_TA_VALUE : '');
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
              <label className="block text-[13.5px] font-bold text-[var(--ja-ink)]">
                Tipo de actuación
              </label>
              <select
                className="ja-input text-sm"
                value={decision === 'nueva' ? NEW_ACTION_TA_VALUE : selectedTa?.id || ''}
                onChange={(e) => handleTaSelect(e.target.value)}
              >
                {activeTas.map((ta) => (
                  <option key={ta.id} value={ta.id}>
                    {ta.code}. {ta.name}
                  </option>
                ))}
                <option value={NEW_ACTION_TA_VALUE}>Nueva actuación</option>
              </select>
            </div>
          </div>
        </div>

        {/* B: Qué propone */}
        <div className="pt-4 border-t border-[var(--ja-border)] space-y-3">
          <h2 className="font-display font-bold text-[16px] text-[var(--ja-ink)]">
            B. ¿Qué propone hacer para el periodo 2028-2034?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {DECISION_ORDER.map((decKey) => {
              const info = config.block3.decisionDescriptions[decKey];
              const selected = decision === decKey;
              return (
                <button
                  key={decKey}
                  type="button"
                  onClick={() => handleDecisionSelect(decKey)}
                  className={`rounded-[8px] border p-3.5 text-left transition flex items-start gap-2.5 ${
                    selected
                      ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)]'
                      : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-border-strong)]'
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full border shrink-0 ${
                      selected
                        ? 'border-[var(--ja-green-700)] bg-white'
                        : 'border-[#9aa8a0] bg-white'
                    }`}
                  >
                    {selected && <span className="h-2 w-2 rounded-full bg-[var(--ja-green-700)]" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-[var(--ja-ink)] leading-snug">
                      {info.label}
                    </div>
                    <p className="text-[12.5px] text-[var(--ja-muted)] mt-1 leading-snug">
                      {info.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* C: Detalle y justificación */}
        <div className="pt-4 border-t border-[var(--ja-border)] space-y-4">
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-[16px] text-[var(--ja-ink)]">
              C. Complete el detalle de su propuesta
            </h2>
            <p className="text-[13px] text-[var(--ja-secondary)] bg-[var(--ja-surface-alt)] border-l-2 border-[var(--ja-green-200)] px-3 py-1.5 rounded-r-[4px]">
              Los campos mostrados se adaptan automáticamente a la opción seleccionada (
              <strong>{getDecisionLabel(config, decision)}</strong>). El importe estimado en euros es
              opcional.
            </p>
          </div>

          {visibleFields.length === 0 ? (
            <p className="text-sm text-[var(--ja-muted)]">
              No hay campos adicionales requeridos para esta opción. Puede añadirla directamente a su
              lista.
            </p>
          ) : (
            <div className="space-y-4">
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
              <button type="button" onClick={resetComposer} className="ja-btn-secondary">
                Cancelar edición
              </button>
            )}
            <button type="button" onClick={handleSaveAction} className="ja-btn-primary">
              <Plus size={16} weight="bold" />
              {editingId ? 'Guardar cambios en la actuación' : 'Añadir actuación a mi lista'}
            </button>
          </div>
        </div>
      </section>

      {/* Lista de actuaciones guardadas */}
      <section className="ja-panel p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[var(--ja-ink)] tabular-nums">
              Actuaciones ya añadidas ({response.actions.length})
            </h2>
            <p className="text-[13px] text-[var(--ja-muted)]">
              Puede añadir tantas actuaciones FEDER o FSE+ como necesite, editarlas o duplicarlas
              antes de confirmar.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="ja-input w-auto py-1.5 px-3 text-sm"
              value={filterFund}
              onChange={(e) => setFilterFund(e.target.value as 'ALL' | FundType)}
            >
              <option value="ALL">Todos los fondos</option>
              <option value="FEDER">Solo FEDER</option>
              <option value="FSE+">Solo FSE+</option>
            </select>
            <select
              className="ja-input w-auto py-1.5 px-3 text-sm"
              value={filterDecision}
              onChange={(e) => setFilterDecision(e.target.value as 'ALL' | ActionDecision)}
            >
              <option value="ALL">Todas las opciones</option>
              {DECISION_ORDER.map((d) => (
                <option key={d} value={d}>
                  {getDecisionLabel(config, d)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredActions.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-[var(--ja-border-strong)] bg-[var(--ja-surface-alt)] p-6 text-center text-[14px] text-[var(--ja-muted)]">
            Todavía no ha añadido ninguna actuación con este filtro. Rellene los apartados{' '}
            <strong>A, B y C</strong> de arriba y pulse <strong>Añadir actuación a mi lista</strong>.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredActions.map((act) => {
              const fieldsForCard = getVisibleActionFields(config, act.decision);
              return (
                <div
                  key={act.id}
                  className="rounded-[8px] border border-[var(--ja-border)] bg-white p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-[4px] bg-[#edf1ee] text-[var(--ja-ink)]">
                          {act.fund}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-[4px] ${DECISION_BADGES[act.decision]}`}
                        >
                          {getDecisionLabel(config, act.decision)}
                        </span>
                        <span className="text-xs text-[var(--ja-muted)]">
                          {act.parentLabel} · {act.oeLabel}
                        </span>
                      </div>
                      <div className="text-[15px] font-bold text-[var(--ja-ink)]">
                        {act.decision === 'nueva'
                          ? formatAnswerValue(act.fieldValues['fld-titulo-nueva']) !== '—'
                            ? `Nueva actuación: ${formatAnswerValue(act.fieldValues['fld-titulo-nueva'])}`
                            : 'Nueva actuación'
                          : act.taLabel || 'Actuación'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEdit(act)}
                        className="ja-btn-secondary py-1.5 px-2.5 text-xs"
                      >
                        <PencilSimple size={13} /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(act)}
                        className="ja-btn-secondary py-1.5 px-2.5 text-xs"
                      >
                        <Copy size={13} /> Duplicar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateActions(response.actions.filter((item) => item.id !== act.id))
                        }
                        className="inline-flex items-center justify-center rounded-[6px] p-1.5 ja-badge-red hover:opacity-90"
                        title="Eliminar actuación"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[13px] rounded-[6px] p-3 bg-[var(--ja-surface-alt)] border border-[var(--ja-border)]">
                    {fieldsForCard.map((f) => {
                      const val = formatFieldAnswer(f, act.fieldValues[f.id]);
                      if (val === '—') return null;
                      return (
                        <div key={f.id}>
                          <span className="font-semibold text-[var(--ja-secondary)]">{f.label}: </span>
                          <span className="text-[var(--ja-ink)]">{val}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--ja-border)]">
          <button type="button" onClick={onPrev} className="ja-btn-secondary">
            <ArrowLeft size={16} />
            Volver al paso 2
          </button>
          <button type="button" onClick={onNext} className="ja-btn-primary">
            Continuar al paso 4: Resumen y firma
            <ArrowRight size={17} weight="bold" />
          </button>
        </div>
      </section>
    </div>
  );
};
