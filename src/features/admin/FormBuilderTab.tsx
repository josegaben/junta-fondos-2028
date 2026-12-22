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
  Rows,
  Sliders,
  Stack,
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
  PresentationMode,
  QuestionType,
} from '../../types/schema';
import { getDecisionLabel, getPresentationMode, getStepLabel } from '../../utils/helpers';

interface FormBuilderTabProps {
  draftConfig: FormConfig;
  onChangeConfig: (next: FormConfig) => void;
}

const BLOCK_OPTIONS: Array<{ key: BlockKey; num: string; title: string; subtitle: string }> = [
  { key: 'block1', num: '1', title: 'Identificación', subtitle: 'Preguntas extra en el paso 1' },
  { key: 'block2', num: '2', title: 'Alineación estratégica', subtitle: 'Preguntas extra en el paso 2' },
  { key: 'block3_action', num: '3', title: 'Campos de actuación', subtitle: 'Con lógica según la opción elegida' },
  { key: 'block4', num: '4', title: 'Cierre y firma', subtitle: 'Preguntas finales antes del PDF' },
];

const QUESTION_TYPES: Array<{ type: QuestionType; label: string; icon: React.ReactNode }> = [
  { type: 'short_text', label: 'Texto corto', icon: <TextT size={15} /> },
  { type: 'long_text', label: 'Párrafo largo', icon: <TextAlignLeft size={15} /> },
  { type: 'single_select', label: 'Selección única', icon: <RadioButton size={15} /> },
  { type: 'multi_select', label: 'Selección múltiple', icon: <CheckSquare size={15} /> },
  { type: 'dropdown', label: 'Desplegable', icon: <ListBullets size={15} /> },
  { type: 'number', label: 'Número / importe', icon: <Hash size={15} /> },
  { type: 'scale', label: 'Escala 1 a 5', icon: <Sliders size={15} /> },
  { type: 'yes_no', label: 'Sí / No', icon: <ToggleLeft size={15} /> },
  { type: 'date', label: 'Fecha', icon: <Calendar size={15} /> },
];

const DECISIONS: ActionDecision[] = ['mantener', 'modificar', 'nueva', 'eliminar'];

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
      placeholder: 'Escriba su respuesta',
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
  const currentMode = getPresentationMode(draftConfig);

  const setPresentationMode = (mode: PresentationMode) => {
    onChangeConfig({ ...draftConfig, presentationMode: mode });
  };

  const updateStepLabel = (key: 'block1' | 'block2' | 'block3' | 'block4', value: string) => {
    onChangeConfig({
      ...draftConfig,
      stepLabels: {
        block1: getStepLabel(draftConfig, 1),
        block2: getStepLabel(draftConfig, 2),
        block3: getStepLabel(draftConfig, 3),
        block4: getStepLabel(draftConfig, 4),
        [key]: value,
      },
    });
  };

  const updateDecisionMeta = (dec: ActionDecision, patch: { label?: string; description?: string }) => {
    onChangeConfig({
      ...draftConfig,
      block3: {
        ...draftConfig.block3,
        decisionDescriptions: {
          ...draftConfig.block3.decisionDescriptions,
          [dec]: {
            ...draftConfig.block3.decisionDescriptions[dec],
            ...patch,
          },
        },
      },
    });
  };

  return (
    <div className="space-y-5">
      {/* Selector de estilo de presentación y nombres de los 4 pasos */}
      <div className="ja-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ja-border)] pb-3">
          <div>
            <h2 className="font-display font-bold text-[15px] text-[var(--ja-ink)]">
              Modo de presentación de las preguntas
            </h2>
            <p className="text-xs text-[var(--ja-muted)]">
              Elija cómo verán la consulta las Consejerías y personalice el título de cada uno de los 4 pasos.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[4px] ja-badge-green">
            {currentMode === 'typeform' ? 'Activo: Pregunta a pregunta' : 'Activo: Ficha por pasos'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setPresentationMode('steps')}
            className={`rounded-[8px] border p-4 text-left transition flex items-start gap-3 ${
              currentMode === 'steps'
                ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)]'
                : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-border-strong)]'
            }`}
          >
            <div
              className={`h-9 w-9 rounded-[6px] flex items-center justify-center shrink-0 ${
                currentMode === 'steps'
                  ? 'bg-[var(--ja-green-700)] text-white'
                  : 'bg-[#edf1ee] text-[var(--ja-secondary)]'
              }`}
            >
              <Rows size={18} />
            </div>
            <div>
              <div className="text-[14px] font-bold text-[var(--ja-ink)]">
                Ficha por pasos (formato Junta)
              </div>
              <p className="text-xs text-[var(--ja-muted)] mt-0.5 leading-snug">
                Muestra todos los campos de cada paso juntos, con el panel lateral de contexto en el paso 1.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPresentationMode('typeform')}
            className={`rounded-[8px] border p-4 text-left transition flex items-start gap-3 ${
              currentMode === 'typeform'
                ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)]'
                : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-border-strong)]'
            }`}
          >
            <div
              className={`h-9 w-9 rounded-[6px] flex items-center justify-center shrink-0 ${
                currentMode === 'typeform'
                  ? 'bg-[var(--ja-green-700)] text-white'
                  : 'bg-[#edf1ee] text-[var(--ja-secondary)]'
              }`}
            >
              <Stack size={18} />
            </div>
            <div>
              <div className="text-[14px] font-bold text-[var(--ja-ink)]">
                Pregunta a pregunta (estilo Typeform)
              </div>
              <p className="text-xs text-[var(--ja-muted)] mt-0.5 leading-snug">
                Guía a la Consejería tarjeta a tarjeta con barra de progreso y botones Anterior / Siguiente.
              </p>
            </div>
          </button>
        </div>

        <div className="pt-2 border-t border-[var(--ja-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {([1, 2, 3, 4] as const).map((n) => {
            const k = `block${n}` as const;
            return (
              <div key={k} className="space-y-1">
                <label className="block text-[11.5px] font-semibold text-[var(--ja-muted)]">
                  Nombre del paso {n}
                </label>
                <input
                  type="text"
                  className="ja-input py-1.5 text-xs font-semibold"
                  value={getStepLabel(draftConfig, n)}
                  onChange={(e) => updateStepLabel(k, e.target.value)}
                />
              </div>
            );
          })}
        </div>
      </div>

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
              className={`rounded-[8px] border p-4 text-left transition ${
                active
                  ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)]'
                  : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-border-strong)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={`font-bold ${active ? 'text-[var(--ja-green-900)]' : 'text-[var(--ja-muted)]'}`}>
                  Paso {b.num}
                </span>
                <span className="tabular-nums font-semibold text-[var(--ja-secondary)]">
                  {count} {count === 1 ? 'campo' : 'campos'}
                </span>
              </div>
              <div className="text-[14.5px] font-bold text-[var(--ja-ink)] mt-1">{b.title}</div>
              <p className="text-xs text-[var(--ja-muted)] mt-0.5">{b.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Editor de textos de las 4 opciones de decisión en Paso 3 */}
      {selectedBlock === 'block3_action' && (
        <div className="ja-panel p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
              Textos de las 4 opciones de decisión (Paso 3)
            </h3>
            <p className="text-xs text-[var(--ja-muted)]">
              Estos títulos y descripciones se muestran en el formulario (en ambos modos), en el PDF oficial y en el Excel consolidado.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {DECISIONS.map((dec) => {
              const meta = draftConfig.block3.decisionDescriptions[dec];
              return (
                <div
                  key={dec}
                  className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-3.5 space-y-2"
                >
                  <div className="text-[11px] font-mono-code font-semibold text-[var(--ja-muted)] uppercase">
                    Clave interna: {dec}
                  </div>
                  <input
                    type="text"
                    className="ja-input py-1.5 text-sm font-semibold"
                    value={meta.label}
                    onChange={(e) => updateDecisionMeta(dec, { label: e.target.value })}
                    placeholder="Etiqueta de la opción"
                  />
                  <input
                    type="text"
                    className="ja-input py-1.5 text-xs"
                    value={meta.description}
                    onChange={(e) => updateDecisionMeta(dec, { description: e.target.value })}
                    placeholder="Descripción breve para la Consejería"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selectedBlock === 'block2' && (
        <div className="ja-panel p-5 space-y-2">
          <label className="block text-sm font-bold text-[var(--ja-ink)]">
            Texto introductorio del Paso 2
          </label>
          <textarea
            rows={2}
            className="ja-input text-sm"
            value={draftConfig.block2.introText}
            onChange={(e) =>
              onChangeConfig({
                ...draftConfig,
                block2: { ...draftConfig.block2, introText: e.target.value },
              })
            }
          />
        </div>
      )}

      <div className="ja-panel p-4 sm:p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-[var(--ja-ink)]">
            Añadir nueva pregunta en este paso
          </span>
          <span className="text-xs text-[var(--ja-muted)]">Seleccione un tipo de campo</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {QUESTION_TYPES.map((qt) => (
            <button
              key={qt.type}
              type="button"
              onClick={() => addQuestion(qt.type)}
              className="ja-btn-secondary py-1.5 px-3 text-xs"
            >
              <span className="text-[var(--ja-green-700)]">{qt.icon}</span>
              <span>{qt.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 ja-panel p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-[var(--ja-border)]">
            <h3 className="font-display font-bold text-sm text-[var(--ja-ink)] tabular-nums">
              Preguntas ({blockFields.length})
            </h3>
            <span className="text-xs text-[var(--ja-muted)]">Orden de aparición</span>
          </div>

          {blockFields.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-[var(--ja-border-strong)] p-6 text-center text-sm text-[var(--ja-muted)]">
              No hay preguntas adicionales en este paso todavía.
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
                    className={`rounded-[8px] border p-3.5 cursor-pointer transition space-y-2 ${
                      isSelected
                        ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)]'
                        : 'border-[var(--ja-border)] bg-white hover:border-[var(--ja-border-strong)]'
                    } ${!f.active ? 'opacity-55' : ''}`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ja-muted)]">
                        <span className="font-bold tabular-nums">{idx + 1}.</span>
                        <span>{QUESTION_TYPES.find((q) => q.type === f.type)?.label || f.type}</span>
                        {f.required && <span className="text-[var(--ja-red-ink)] font-semibold">· Obligatoria</span>}
                        {!f.active && <span className="font-semibold" style={{ color: 'var(--ja-amber-ink)' }}>· Oculta</span>}
                      </div>
                      <div className="text-[14px] font-semibold text-[var(--ja-ink)] mt-0.5 line-clamp-2">
                        {f.label}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[var(--ja-border)]/70">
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
                          className="p-1.5 rounded hover:bg-white text-[var(--ja-secondary)]"
                          title={f.active ? 'Ocultar' : 'Mostrar'}
                        >
                          {f.active ? <Eye size={14} /> : <EyeSlash size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateField(f);
                          }}
                          className="p-1.5 rounded hover:bg-white text-[var(--ja-secondary)]"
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
                          className="p-1.5 rounded ja-badge-red hover:opacity-90"
                          title="Eliminar"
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

        <div className="lg:col-span-7 space-y-5">
          {selectedField ? (
            <>
              <div className="ja-panel p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--ja-border)] pb-3">
                  <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
                    Propiedades de la pregunta
                  </h3>
                  {selectedField.systemKey && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-[4px] ja-badge-green">
                      Campo del documento base
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">
                      Texto de la pregunta
                    </label>
                    <input
                      type="text"
                      className="ja-input"
                      value={selectedField.label}
                      onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">
                      Tipo de campo
                    </label>
                    <select
                      className="ja-input"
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
                    <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedField.required}
                        onChange={(e) => updateField(selectedField.id, { required: e.target.checked })}
                        className="h-4 w-4 accent-[#006837]"
                      />
                      Obligatoria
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

                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">
                      Texto de ayuda <span className="font-normal text-[var(--ja-muted)]">(opcional)</span>
                    </label>
                    <input
                      type="text"
                      className="ja-input"
                      placeholder="Explicación breve debajo de la pregunta"
                      value={selectedField.helpText || ''}
                      onChange={(e) => updateField(selectedField.id, { helpText: e.target.value })}
                    />
                  </div>

                  {!hasOptions(selectedField.type) &&
                    selectedField.type !== 'yes_no' &&
                    selectedField.type !== 'scale' && (
                      <div className="sm:col-span-2 space-y-1">
                        <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">
                          Ejemplo orientativo (placeholder)
                        </label>
                        <input
                          type="text"
                          className="ja-input"
                          value={selectedField.placeholder || ''}
                          onChange={(e) => updateField(selectedField.id, { placeholder: e.target.value })}
                        />
                      </div>
                    )}
                </div>

                {hasOptions(selectedField.type) && (
                  <div className="pt-3 border-t border-[var(--ja-border)] space-y-2.5">
                    <div className="text-[13px] font-bold text-[var(--ja-ink)]">
                      Opciones de respuesta
                    </div>
                    <div className="space-y-2">
                      {(selectedField.options || []).map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            className="ja-input py-1.5 text-sm"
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
                            className="p-2 rounded-[6px] ja-badge-red"
                          >
                            <Trash size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        className="ja-input py-1.5 text-sm"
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
                        className="ja-btn-primary py-1.5 px-3 text-xs shrink-0"
                      >
                        <Plus size={14} weight="bold" /> Añadir
                      </button>
                    </div>
                  </div>
                )}

                {selectedField.block === 'block3_action' && (
                  <div className="pt-3 border-t border-[var(--ja-border)] space-y-2">
                    <div className="text-[13px] font-bold text-[var(--ja-ink)]">
                      Mostrar esta pregunta cuando la opción elegida sea
                    </div>
                    <p className="text-xs text-[var(--ja-muted)]">
                      Si no marca ninguna opción, se mostrará siempre.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {DECISIONS.map((d) => {
                        const checked = (selectedField.showWhenDecisions || []).includes(d);
                        return (
                          <label
                            key={d}
                            className={`flex items-center gap-2 rounded-[6px] border px-3 py-2 text-[13px] font-semibold cursor-pointer ${
                              checked
                                ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-green-900)]'
                                : 'border-[var(--ja-border)] bg-white text-[var(--ja-secondary)]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleDecisionVisibility(selectedField, d)}
                              className="h-4 w-4 accent-[#006837]"
                            />
                            {getDecisionLabel(draftConfig, d)}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="ja-panel p-5 space-y-3 bg-[var(--ja-surface-alt)]">
                <div className="text-xs font-bold text-[var(--ja-green-900)]">
                  Vista previa en vivo (así lo verá la Consejería)
                </div>
                <div className="rounded-[8px] border border-[var(--ja-border)] bg-white p-4">
                  <DynamicFieldRenderer
                    field={selectedField}
                    value={previewAnswer}
                    onChange={setPreviewAnswer}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="ja-panel p-10 text-center text-sm text-[var(--ja-muted)]">
              Seleccione una pregunta de la lista o cree una nueva para editarla.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
