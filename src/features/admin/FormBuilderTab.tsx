import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckSquare,
  Copy,
  Eye,
  EyeSlash,
  Hash,
  ListBullets,
  Plus,
  RadioButton,
  Sliders,
  TextAlignLeft,
  TextT,
  ToggleLeft,
  Trash,
} from '@phosphor-icons/react';
import { DynamicFieldRenderer } from '../../components/DynamicFieldRenderer';
import type {
  ActionDecision,
  BlockKey,
  CustomField,
  FieldAnswerValue,
  FormConfig,
  QuestionType,
} from '../../types/schema';
import { DECISION_LABELS } from '../../utils/helpers';

interface FormBuilderTabProps {
  draftConfig: FormConfig;
  onChangeConfig: (next: FormConfig) => void;
}

const BLOCK_OPTIONS: Array<{ key: BlockKey; code: string; title: string; subtitle: string }> = [
  { key: 'block1', code: '01', title: 'Contexto e Identificación', subtitle: 'Preguntas adicionales tras identificar Consejería' },
  { key: 'block2', code: '02', title: 'Alineación Estratégica', subtitle: 'Preguntas tras vincular estrategias' },
  { key: 'block3_action', code: '03', title: 'Campos de Actuación', subtitle: 'Con lógica condicional según decisión' },
  { key: 'block4', code: '04', title: 'Cierre y Firma', subtitle: 'Antes de exportar el PDF para firma' },
];

const QUESTION_TYPES: Array<{ type: QuestionType; label: string; icon: React.ReactNode }> = [
  { type: 'short_text', label: 'Texto corto', icon: <TextT size={15} /> },
  { type: 'long_text', label: 'Párrafo largo', icon: <TextAlignLeft size={15} /> },
  { type: 'single_select', label: 'Selección única', icon: <RadioButton size={15} /> },
  { type: 'multi_select', label: 'Selección múltiple', icon: <CheckSquare size={15} /> },
  { type: 'dropdown', label: 'Desplegable', icon: <ListBullets size={15} /> },
  { type: 'number', label: 'Número / Importe', icon: <Hash size={15} /> },
  { type: 'scale', label: 'Escala 1 a 5', icon: <Sliders size={15} /> },
  { type: 'yes_no', label: 'Sí / No', icon: <ToggleLeft size={15} /> },
  { type: 'date', label: 'Fecha', icon: <Calendar size={15} /> },
];

const DECISIONS: ActionDecision[] = ['eliminar', 'mantener', 'modificar', 'nueva'];

export const FormBuilderTab: React.FC<FormBuilderTabProps> = ({
  draftConfig,
  onChangeConfig,
}) => {
  const [selectedBlock, setSelectedBlock] = useState<BlockKey>('block3_action');
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [previewAnswer, setPreviewAnswer] = useState<FieldAnswerValue | undefined>(undefined);
  const [newOptionText, setNewOptionText] = useState('');

  const blockFields = useMemo(
    () =>
      [...draftConfig.fields]
        .filter((f) => f.block === selectedBlock)
        .sort((a, b) => a.order - b.order),
    [draftConfig.fields, selectedBlock],
  );

  const selectedField = useMemo(
    () => blockFields.find((f) => f.id === selectedFieldId) || blockFields[0] || null,
    [blockFields, selectedFieldId],
  );

  const updateField = (id: string, patch: Partial<CustomField>) => {
    onChangeConfig({
      ...draftConfig,
      fields: draftConfig.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const addQuestion = (type: QuestionType) => {
    const needsOptions = type === 'single_select' || type === 'multi_select' || type === 'dropdown';
    const nextOrder = blockFields.length ? Math.max(...blockFields.map((f) => f.order)) + 1 : 1;
    const newField: CustomField = {
      id: `fld-${Date.now().toString(36)}`,
      block: selectedBlock,
      label: 'Nueva pregunta personalizada',
      helpText: '',
      placeholder: 'Escriba su respuesta...',
      type,
      required: false,
      options: needsOptions ? ['Opción 1', 'Opción 2'] : undefined,
      showWhenDecisions: selectedBlock === 'block3_action' ? ['modificar', 'nueva'] : undefined,
      active: true,
      order: nextOrder,
    };
    onChangeConfig({
      ...draftConfig,
      fields: [...draftConfig.fields, newField],
    });
    setSelectedFieldId(newField.id);
    setPreviewAnswer(undefined);
  };

  const moveField = (id: string, direction: -1 | 1) => {
    const idx = blockFields.findIndex((f) => f.id === id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= blockFields.length) return;
    const reordered = [...blockFields];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    const orderMap = new Map(reordered.map((f, i) => [f.id, i + 1]));
    onChangeConfig({
      ...draftConfig,
      fields: draftConfig.fields.map((f) => (orderMap.has(f.id) ? { ...f, order: orderMap.get(f.id)! } : f)),
    });
  };

  const duplicateField = (field: CustomField) => {
    const nextOrder = blockFields.length ? Math.max(...blockFields.map((f) => f.order)) + 1 : 1;
    const clone: CustomField = {
      ...field,
      id: `fld-${Date.now().toString(36)}`,
      systemKey: undefined,
      label: `${field.label} (copia)`,
      order: nextOrder,
    };
    onChangeConfig({
      ...draftConfig,
      fields: [...draftConfig.fields, clone],
    });
    setSelectedFieldId(clone.id);
  };

  const deleteField = (id: string) => {
    onChangeConfig({
      ...draftConfig,
      fields: draftConfig.fields.filter((f) => f.id !== id),
    });
    if (selectedFieldId === id) setSelectedFieldId(null);
  };

  const toggleDecisionVisibility = (field: CustomField, dec: ActionDecision) => {
    const current = field.showWhenDecisions || [];
    const next = current.includes(dec) ? current.filter((d) => d !== dec) : [...current, dec];
    updateField(field.id, { showWhenDecisions: next });
  };

  const hasOptions = (t: QuestionType) => t === 'single_select' || t === 'multi_select' || t === 'dropdown';

  return (
    <div className="space-y-6">
      {/* Selector de Bloque */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {BLOCK_OPTIONS.map((b) => {
          const count = draftConfig.fields.filter((f) => f.block === b.key && f.active).length;
          const active = selectedBlock === b.key;
          return (
            <button
              key={b.key}
              type="button"
              onClick={() => {
                setSelectedBlock(b.key);
                setSelectedFieldId(null);
                setPreviewAnswer(undefined);
              }}
              className={`rounded-[12px] border p-4 text-left transition ${
                active
                  ? 'bg-[var(--sr-btn-bg)] text-[var(--sr-btn-ink)] border-[var(--sr-btn-bg)]'
                  : 'bg-[var(--sr-bg-card)] text-[var(--sr-ink)] border-[var(--sr-border)] hover:border-[var(--sr-border-strong)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono-code">
                <span className={active ? 'opacity-70' : 'text-[var(--ja-accent)]'}>
                  BLOQUE {b.code}
                </span>
                <span className="tabular-nums opacity-75">{count} campos</span>
              </div>
              <div className="text-sm font-semibold mt-1.5">{b.title}</div>
              <p className={`text-xs mt-0.5 leading-snug ${active ? 'opacity-70' : 'text-[var(--sr-ink-muted)]'}`}>
                {b.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Paleta estilo Speedrun con chips de cristal */}
      <div className="sr-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
            + Añadir nueva pregunta (estilo Typeform)
          </span>
          <span className="text-xs text-[var(--sr-ink-muted)]">Seleccione el tipo de campo</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {QUESTION_TYPES.map((qt) => (
            <button
              key={qt.type}
              type="button"
              onClick={() => addQuestion(qt.type)}
              className="sr-chip text-xs"
            >
              {qt.icon}
              <span>{qt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Lista + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 sr-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--sr-border)]">
            <h3 className="font-display font-semibold text-sm text-[var(--sr-ink)] tabular-nums">
              Preguntas ({blockFields.length})
            </h3>
            <span className="text-[11px] font-mono-code text-[var(--sr-ink-muted)]">Orden</span>
          </div>

          {blockFields.length === 0 ? (
            <div className="rounded-[10px] border border-dashed border-[var(--sr-border-strong)] p-6 text-center text-xs text-[var(--sr-ink-muted)]">
              No hay preguntas adicionales en este bloque todavía.
            </div>
          ) : (
            <div className="space-y-2">
              {blockFields.map((f, idx) => {
                const isSelected = selectedField?.id === f.id;
                return (
                  <div
                    key={f.id}
                    onClick={() => {
                      setSelectedFieldId(f.id);
                      setPreviewAnswer(undefined);
                    }}
                    className={`rounded-[10px] border p-3.5 cursor-pointer transition space-y-2.5 ${
                      isSelected
                        ? 'border-[var(--sr-ink)] bg-[var(--sr-bg-elevated)]'
                        : 'border-[var(--sr-border)] bg-[var(--sr-bg-surface)] hover:border-[var(--sr-border-strong)]'
                    } ${!f.active ? 'opacity-50' : ''}`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-code text-[var(--sr-ink-muted)]">
                        <span>0{idx + 1}</span>
                        <span>· {QUESTION_TYPES.find((q) => q.type === f.type)?.label || f.type}</span>
                        {f.required && <span className="text-[var(--ja-accent)]">· oblig.</span>}
                        {!f.active && <span style={{ color: 'var(--sr-amber-ink)' }}>· oculta</span>}
                      </div>
                      <div className="text-sm font-medium text-[var(--sr-ink)] mt-1 line-clamp-2">
                        {f.label}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[var(--sr-border)]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(f.id, -1);
                          }}
                          disabled={idx === 0}
                          className="p-1.5 rounded-[6px] hover:bg-[var(--sr-btn-sec-bg-hover)] disabled:opacity-30"
                          title="Subir"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(f.id, 1);
                          }}
                          disabled={idx === blockFields.length - 1}
                          className="p-1.5 rounded-[6px] hover:bg-[var(--sr-btn-sec-bg-hover)] disabled:opacity-30"
                          title="Bajar"
                        >
                          <ArrowDown size={13} />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateField(f.id, { active: !f.active });
                          }}
                          className="p-1.5 rounded-[6px] hover:bg-[var(--sr-btn-sec-bg-hover)] text-[var(--sr-ink-secondary)]"
                          title={f.active ? 'Ocultar' : 'Mostrar'}
                        >
                          {f.active ? <Eye size={13} /> : <EyeSlash size={13} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateField(f);
                          }}
                          className="p-1.5 rounded-[6px] hover:bg-[var(--sr-btn-sec-bg-hover)] text-[var(--sr-ink-secondary)]"
                          title="Duplicar"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteField(f.id);
                          }}
                          className="p-1.5 rounded-[6px] sr-badge-red"
                          title="Eliminar"
                        >
                          <Trash size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-5">
          {selectedField ? (
            <>
              <div className="sr-card p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[var(--sr-border)] pb-3.5">
                  <h3 className="font-display font-semibold text-sm text-[var(--sr-ink)]">
                    Propiedades de la pregunta
                  </h3>
                  {selectedField.systemKey && (
                    <span className="text-[11px] font-mono-code px-2 py-0.5 rounded-[5px] sr-badge-ok">
                      CAMPO BASE
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                      Etiqueta / enunciado
                    </label>
                    <input
                      type="text"
                      className="sr-input"
                      value={selectedField.label}
                      onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                      Tipo de campo
                    </label>
                    <select
                      className="sr-input"
                      value={selectedField.type}
                      onChange={(e) => {
                        const nextType = e.target.value as QuestionType;
                        updateField(selectedField.id, {
                          type: nextType,
                          options:
                            hasOptions(nextType) && (!selectedField.options || selectedField.options.length === 0)
                              ? ['Opción 1', 'Opción 2']
                              : selectedField.options,
                        });
                        setPreviewAnswer(undefined);
                      }}
                    >
                      {QUESTION_TYPES.map((qt) => (
                        <option key={qt.type} value={qt.type}>
                          {qt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end gap-5 pb-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--sr-ink)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedField.required}
                        onChange={(e) => updateField(selectedField.id, { required: e.target.checked })}
                        className="h-4 w-4 accent-[#2dd47c]"
                      />
                      Obligatoria
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--sr-ink)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedField.active}
                        onChange={(e) => updateField(selectedField.id, { active: e.target.checked })}
                        className="h-4 w-4 accent-[#2dd47c]"
                      />
                      Activa
                    </label>
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                      Texto de ayuda (opcional)
                    </label>
                    <input
                      type="text"
                      className="sr-input"
                      placeholder="Explicación breve debajo de la pregunta..."
                      value={selectedField.helpText || ''}
                      onChange={(e) => updateField(selectedField.id, { helpText: e.target.value })}
                    />
                  </div>

                  {!hasOptions(selectedField.type) &&
                    selectedField.type !== 'yes_no' &&
                    selectedField.type !== 'scale' && (
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                          Placeholder orientativo
                        </label>
                        <input
                          type="text"
                          className="sr-input"
                          value={selectedField.placeholder || ''}
                          onChange={(e) => updateField(selectedField.id, { placeholder: e.target.value })}
                        />
                      </div>
                    )}
                </div>

                {hasOptions(selectedField.type) && (
                  <div className="pt-4 border-t border-[var(--sr-border)] space-y-3">
                    <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
                      Opciones de respuesta
                    </div>
                    <div className="space-y-2">
                      {(selectedField.options || []).map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            className="sr-input py-1.5 text-sm"
                            value={opt}
                            onChange={(e) => {
                              const next = [...(selectedField.options || [])];
                              next[idx] = e.target.value;
                              updateField(selectedField.id, { options: next });
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = (selectedField.options || []).filter((_, i) => i !== idx);
                              updateField(selectedField.id, { options: next });
                            }}
                            className="p-2 rounded-[8px] sr-badge-red"
                          >
                            <Trash size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        className="sr-input py-1.5 text-sm"
                        placeholder="Escribir nueva opción..."
                        value={newOptionText}
                        onChange={(e) => setNewOptionText(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newOptionText.trim()) return;
                          updateField(selectedField.id, {
                            options: [...(selectedField.options || []), newOptionText.trim()],
                          });
                          setNewOptionText('');
                        }}
                        className="sr-btn-primary shrink-0"
                      >
                        <Plus size={14} weight="bold" /> Añadir
                      </button>
                    </div>
                  </div>
                )}

                {selectedField.block === 'block3_action' && (
                  <div className="pt-4 border-t border-[var(--sr-border)] space-y-2.5">
                    <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
                      Lógica condicional por decisión
                    </div>
                    <p className="text-xs text-[var(--sr-ink-muted)]">
                      Si no marca ninguna, aparecerá en todas las decisiones.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {DECISIONS.map((d) => {
                        const checked = (selectedField.showWhenDecisions || []).includes(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => toggleDecisionVisibility(selectedField, d)}
                            className={`sr-chip justify-start text-xs py-2 ${
                              checked ? 'sr-chip-selected' : ''
                            }`}
                          >
                            {DECISION_LABELS[d]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Vista previa en directo */}
              <div className="sr-card p-5 space-y-3 bg-[var(--sr-bg-surface)]">
                <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
                  Vista previa en vivo
                </div>
                <div className="rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-base)] p-4">
                  <DynamicFieldRenderer
                    field={selectedField}
                    value={previewAnswer}
                    onChange={setPreviewAnswer}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="sr-card p-10 text-center text-sm text-[var(--sr-ink-muted)]">
              Seleccione una pregunta de la lista o cree una nueva para editarla.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
