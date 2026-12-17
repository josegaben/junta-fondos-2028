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

const BLOCK_OPTIONS: Array<{ key: BlockKey; title: string; subtitle: string }> = [
  { key: 'block1', title: 'Bloque 1 · Contexto e Identificación', subtitle: 'Preguntas adicionales tras identificar Consejería' },
  { key: 'block2', title: 'Bloque 2 · Alineación Estratégica', subtitle: 'Preguntas adicionales tras vincular estrategias' },
  { key: 'block3_action', title: 'Bloque 3 · Campos de Actuación', subtitle: 'Campos que rellena la Consejería en cada actuación (con lógica condicional)' },
  { key: 'block4', title: 'Bloque 4 · Cierre y Firma', subtitle: 'Preguntas finales antes de exportar el PDF para firma' },
];

const QUESTION_TYPES: Array<{ type: QuestionType; label: string; icon: React.ReactNode }> = [
  { type: 'short_text', label: 'Texto corto', icon: <TextT size={16} /> },
  { type: 'long_text', label: 'Párrafo largo', icon: <TextAlignLeft size={16} /> },
  { type: 'single_select', label: 'Selección única', icon: <RadioButton size={16} /> },
  { type: 'multi_select', label: 'Selección múltiple', icon: <CheckSquare size={16} /> },
  { type: 'dropdown', label: 'Desplegable', icon: <ListBullets size={16} /> },
  { type: 'number', label: 'Número / Importe', icon: <Hash size={16} /> },
  { type: 'scale', label: 'Escala 1 a 5', icon: <Sliders size={16} /> },
  { type: 'yes_no', label: 'Sí / No', icon: <ToggleLeft size={16} /> },
  { type: 'date', label: 'Fecha', icon: <Calendar size={16} /> },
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
    <div className="space-y-5">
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
              className={`rounded-xl border p-3.5 text-left transition ${
                active
                  ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] ring-2 ring-[var(--ja-green-700)]/15'
                  : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-500)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--ja-green-900)]">{b.title}</span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--ja-green-100)] text-[var(--ja-green-900)]">
                  {count}
                </span>
              </div>
              <p className="text-[11px] text-[var(--ja-muted)] mt-1 leading-snug">{b.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Paleta rápida estilo Typeform para añadir pregunta */}
      <div className="ja-card p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--ja-green-900)]">
            + Añadir nueva pregunta en este bloque (estilo Typeform)
          </span>
          <span className="text-xs text-[var(--ja-muted)]">Haz clic en el tipo de campo</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {QUESTION_TYPES.map((qt) => (
            <button
              key={qt.type}
              type="button"
              onClick={() => addQuestion(qt.type)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-700)] hover:bg-[var(--ja-green-50)] px-3 py-2 text-xs font-semibold text-[var(--ja-ink)] transition"
            >
              <span className="text-[var(--ja-green-700)]">{qt.icon}</span>
              <span>{qt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Panel dividido: Lista izquierda + Inspector / Preview derecha */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Lista de preguntas */}
        <div className="lg:col-span-5 ja-card p-4 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--ja-border)]">
            <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
              Preguntas del bloque ({blockFields.length})
            </h3>
            <span className="text-[11px] text-[var(--ja-muted)]">Orden de aparición</span>
          </div>

          {blockFields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--ja-border-strong)] p-6 text-center text-xs text-[var(--ja-muted)]">
              No hay preguntas adicionales en este bloque todavía. Añade una desde la barra superior.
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
                    className={`rounded-xl border p-3 cursor-pointer transition space-y-2 ${
                      isSelected
                        ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)]'
                        : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-500)]'
                    } ${!f.active ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ja-muted)]">
                          <span className="font-mono-code">#{idx + 1}</span>
                          <span>· {QUESTION_TYPES.find((q) => q.type === f.type)?.label || f.type}</span>
                          {f.required && <span className="text-[var(--ja-red-700)]">· Obligatoria</span>}
                          {!f.active && <span className="text-[var(--ja-amber-700)]">· Oculta</span>}
                        </div>
                        <div className="text-sm font-semibold text-[var(--ja-ink)] mt-0.5 line-clamp-2">
                          {f.label}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-[var(--ja-border)]/60">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(f.id, -1);
                          }}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-white disabled:opacity-30"
                          title="Subir"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(f.id, 1);
                          }}
                          disabled={idx === blockFields.length - 1}
                          className="p-1 rounded hover:bg-white disabled:opacity-30"
                          title="Bajar"
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateField(f.id, { active: !f.active });
                          }}
                          className="p-1.5 rounded hover:bg-white text-[var(--ja-muted)]"
                          title={f.active ? 'Ocultar pregunta' : 'Mostrar pregunta'}
                        >
                          {f.active ? <Eye size={14} /> : <EyeSlash size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateField(f);
                          }}
                          className="p-1.5 rounded hover:bg-white text-[var(--ja-muted)]"
                          title="Duplicar"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteField(f.id);
                          }}
                          className="p-1.5 rounded hover:bg-[var(--ja-red-50)] text-[var(--ja-red-700)]"
                          title="Eliminar pregunta"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Inspector visual + Vista previa en directo */}
        <div className="lg:col-span-7 space-y-5">
          {selectedField ? (
            <>
              <div className="ja-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--ja-border)] pb-3">
                  <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
                    Propiedades de la pregunta seleccionada
                  </h3>
                  {selectedField.systemKey && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[var(--ja-green-100)] text-[var(--ja-green-900)]">
                      Campo del documento base
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                      Texto de la pregunta / etiqueta
                    </label>
                    <input
                      type="text"
                      className="w-full rounded-xl border border-[var(--ja-border)] px-3.5 py-2 text-sm"
                      value={selectedField.label}
                      onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                      Tipo de campo
                    </label>
                    <select
                      className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm bg-white"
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

                  <div className="flex items-end gap-4 pb-1">
                    <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedField.required}
                        onChange={(e) => updateField(selectedField.id, { required: e.target.checked })}
                        className="h-4 w-4 accent-[#006837]"
                      />
                      Respuesta obligatoria
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedField.active}
                        onChange={(e) => updateField(selectedField.id, { active: e.target.checked })}
                        className="h-4 w-4 accent-[#006837]"
                      />
                      Activa
                    </label>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                      Texto de ayuda para la Consejería (opcional)
                    </label>
                    <input
                      type="text"
                      className="w-full rounded-xl border border-[var(--ja-border)] px-3.5 py-2 text-sm"
                      placeholder="Explicación breve debajo de la pregunta..."
                      value={selectedField.helpText || ''}
                      onChange={(e) => updateField(selectedField.id, { helpText: e.target.value })}
                    />
                  </div>

                  {!hasOptions(selectedField.type) &&
                    selectedField.type !== 'yes_no' &&
                    selectedField.type !== 'scale' && (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-[var(--ja-ink)] mb-1">
                          Texto orientativo dentro del campo (placeholder)
                        </label>
                        <input
                          type="text"
                          className="w-full rounded-xl border border-[var(--ja-border)] px-3.5 py-2 text-sm"
                          value={selectedField.placeholder || ''}
                          onChange={(e) => updateField(selectedField.id, { placeholder: e.target.value })}
                        />
                      </div>
                    )}
                </div>

                {/* Editor de opciones para select / multi_select / dropdown */}
                {hasOptions(selectedField.type) && (
                  <div className="pt-2 border-t border-[var(--ja-border)] space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[var(--ja-green-900)]">
                      Opciones de respuesta
                    </div>
                    <div className="space-y-1.5">
                      {(selectedField.options || []).map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            className="flex-1 rounded-lg border border-[var(--ja-border)] px-3 py-1.5 text-sm"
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
                            className="p-1.5 rounded-lg text-[var(--ja-red-700)] hover:bg-[var(--ja-red-50)]"
                          >
                            <Trash size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        className="flex-1 rounded-lg border border-[var(--ja-border)] px-3 py-1.5 text-sm"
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
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--ja-green-700)] text-white px-3 py-1.5 text-xs font-semibold"
                      >
                        <Plus size={14} /> Añadir opción
                      </button>
                    </div>
                  </div>
                )}

                {/* Lógica condicional en Bloque 3 */}
                {selectedField.block === 'block3_action' && (
                  <div className="pt-3 border-t border-[var(--ja-border)] space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-[var(--ja-green-900)]">
                      Lógica condicional: mostrar esta pregunta cuando la decisión sea
                    </div>
                    <p className="text-[11px] text-[var(--ja-muted)]">
                      Si no marcas ninguna, aparecerá siempre en todas las decisiones.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {DECISIONS.map((d) => {
                        const checked = (selectedField.showWhenDecisions || []).includes(d);
                        return (
                          <label
                            key={d}
                            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                              checked
                                ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-green-900)]'
                                : 'border-[var(--ja-border)] bg-white'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleDecisionVisibility(selectedField, d)}
                              className="h-4 w-4 accent-[#006837]"
                            />
                            {DECISION_LABELS[d]}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Vista previa en vivo de esta pregunta */}
              <div className="ja-card p-5 space-y-3 bg-[var(--ja-surface-alt)]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ja-green-700)]">
                  Vista previa en vivo (así lo verá la Consejería)
                </div>
                <div className="rounded-xl bg-white border border-[var(--ja-border)] p-4">
                  <DynamicFieldRenderer
                    field={selectedField}
                    value={previewAnswer}
                    onChange={setPreviewAnswer}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="ja-card p-8 text-center text-sm text-[var(--ja-muted)]">
              Selecciona una pregunta de la lista o crea una nueva para editarla.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
