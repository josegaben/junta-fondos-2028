import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Copy,
  ListChecks,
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

const DECISION_STYLES: Record<ActionDecision, string> = {
  eliminar: 'bg-[#fdf2f2] text-[#b42318] border-[#f6c8c8]',
  mantener: 'bg-[#eef5fc] text-[#175cd3] border-[#c4dcf7]',
  modificar: 'bg-[#fdf3d7] text-[#9a6700] border-[#f4d88c]',
  nueva: 'bg-[#e6f2e8] text-[#00522b] border-[#c3dfc8]',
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

  // Sincronizar cascada cuando cambia el fondo o grupo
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

  // Atajos de teclado 1-4 estilo Typeform cuando el foco no está en un campo de texto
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
    <div className="space-y-6">
      {/* Constructor jerárquico de actuaciones */}
      <section className="ja-card overflow-hidden">
        <div className="ja-band-header px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ListChecks size={20} weight="bold" />
            <h2 className="font-display font-bold text-base sm:text-lg">
              Bloque 3. Revisión y propuesta de actuaciones 2028-2034
            </h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/80 text-[var(--ja-green-900)]">
            {response.actions.length} actuaciones registradas
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <p className="text-sm text-[var(--ja-ink)] leading-relaxed">{config.block3.introText}</p>

          {editingId && (
            <div className="rounded-xl bg-[var(--ja-amber-100)] border border-[var(--ja-amber-200)] px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs sm:text-sm font-semibold text-[#5c3d00]">
                Editando actuación existente. Al guardar se actualizará en el listado inferior.
              </span>
              <button
                type="button"
                onClick={resetComposer}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#5c3d00] hover:underline"
              >
                <X size={14} /> Cancelar edición
              </button>
            </div>
          )}

          {/* Paso 1: Desplegables jerárquicos */}
          <div className="rounded-2xl border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--ja-green-900)]">
                Paso 1 · Seleccione programa y nivel del Anexo II (2021-2027)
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
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                      fund === f
                        ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-700)] text-white'
                        : 'border-[var(--ja-border)] bg-white text-[var(--ja-ink)] hover:border-[var(--ja-green-500)]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                  {fund === 'FEDER' ? 'Objetivo Político (OP)' : 'Prioridad FSE+'}
                </label>
                <select
                  className="w-full rounded-xl border border-[var(--ja-border)] bg-white px-3 py-2.5 text-xs sm:text-sm"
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

              <div>
                <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                  Objetivo Específico (OE)
                </label>
                <select
                  className="w-full rounded-xl border border-[var(--ja-border)] bg-white px-3 py-2.5 text-xs sm:text-sm"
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

              <div>
                <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                  Tipo de Actuación (TA)
                </label>
                {decision === 'nueva' ? (
                  <div className="rounded-xl border border-[var(--ja-green-200)] bg-[var(--ja-green-50)] px-3 py-2.5 text-xs text-[var(--ja-green-900)] font-medium">
                    Nueva actuación vinculada directamente al OE {selectedOe?.code}
                  </div>
                ) : (
                  <select
                    className="w-full rounded-xl border border-[var(--ja-border)] bg-white px-3 py-2.5 text-xs sm:text-sm"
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

          {/* Paso 2: Decisión estilo Typeform */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--ja-green-900)]">
                Paso 2 · Indique la propuesta para el periodo 2028-2034
              </div>
              <span className="text-[11px] text-[var(--ja-muted)] hidden sm:inline">
                Atajo rápido: teclas 1 · 2 · 3 · 4
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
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
                    className={`rounded-xl border p-3.5 text-left transition flex flex-col justify-between gap-2 ${
                      selected
                        ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] ring-2 ring-[var(--ja-green-700)]/20'
                        : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-500)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-mono-code font-bold border ${
                          selected
                            ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                            : 'bg-[var(--ja-bg)] text-[var(--ja-muted)] border-[var(--ja-border)]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      {selected && (
                        <CheckCircle size={18} weight="fill" className="text-[var(--ja-green-700)]" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[var(--ja-ink)]">{info.label}</div>
                      <p className="text-xs text-[var(--ja-muted)] mt-0.5 leading-snug">
                        {info.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso 3: Campos dinámicos según la decisión */}
          <div className="rounded-2xl border border-[var(--ja-border)] bg-white p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ja-green-900)]">
              <Sparkle size={15} weight="duotone" />
              Paso 3 · Información adicional para esta actuación ({DECISION_LABELS[decision]})
            </div>

            {visibleFields.length === 0 ? (
              <p className="text-xs text-[var(--ja-muted)]">
                No hay campos adicionales configurados para esta decisión. Puede añadir la actuación directamente.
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

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetComposer}
                  className="rounded-xl border border-[var(--ja-border)] px-4 py-2 text-sm font-semibold text-[var(--ja-ink)] hover:bg-[var(--ja-bg)]"
                >
                  Cancelar
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveAction}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--ja-green-700)] hover:bg-[var(--ja-green-900)] text-white font-semibold px-5 py-2.5 text-sm transition shadow-sm"
              >
                <Plus size={16} weight="bold" />
                {editingId ? 'Guardar cambios de la actuación' : 'Añadir actuación a la consulta'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bandeja de actuaciones guardadas */}
      <section className="ja-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-[var(--ja-ink)]">
              Actuaciones incluidas en esta consulta ({response.actions.length})
            </h3>
            <p className="text-xs text-[var(--ja-muted)]">
              Revise, edite o duplique las actuaciones antes de pasar al resumen final y firma.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-1.5 text-xs font-medium"
              value={filterFund}
              onChange={(e) => setFilterFund(e.target.value as 'ALL' | FundType)}
            >
              <option value="ALL">Todos los fondos</option>
              <option value="FEDER">Solo FEDER</option>
              <option value="FSE+">Solo FSE+</option>
            </select>
            <select
              className="rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-1.5 text-xs font-medium"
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
          <div className="rounded-xl border border-dashed border-[var(--ja-border-strong)] bg-[var(--ja-bg)] p-6 text-center text-sm text-[var(--ja-muted)]">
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
                  className="rounded-xl border border-[var(--ja-border)] bg-white p-4 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--ja-green-100)] text-[var(--ja-green-900)]">
                          {act.fund}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded border ${DECISION_STYLES[act.decision]}`}
                        >
                          {DECISION_LABELS[act.decision]}
                        </span>
                        <span className="text-xs text-[var(--ja-muted)]">
                          {act.parentLabel} · {act.oeLabel}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[var(--ja-ink)]">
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
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--ja-border)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--ja-bg)]"
                      >
                        <PencilSimple size={14} /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(act)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--ja-border)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--ja-bg)]"
                      >
                        <Copy size={14} /> Duplicar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateActions(response.actions.filter((item) => item.id !== act.id))
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-[var(--ja-red-700)] hover:bg-[var(--ja-red-50)]"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs bg-[var(--ja-surface-alt)] rounded-lg p-3 border border-[var(--ja-border)]/70">
                    {fieldsForCard.map((f) => {
                      const val = formatAnswerValue(act.fieldValues[f.id]);
                      if (val === '—') return null;
                      return (
                        <div key={f.id}>
                          <span className="font-semibold text-[var(--ja-muted)]">{f.label}: </span>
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

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--ja-border)] bg-white hover:bg-[var(--ja-bg)] text-[var(--ja-ink)] font-semibold px-4 py-2.5 text-sm transition"
          >
            <ArrowLeft size={16} />
            Anterior: Bloque 2
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--ja-green-700)] hover:bg-[var(--ja-green-900)] text-white font-semibold px-5 py-2.5 text-sm transition shadow-sm"
          >
            Continuar al Bloque 4: Resumen y firma
            <ArrowRight size={17} weight="bold" />
          </button>
        </div>
      </section>
    </div>
  );
};
