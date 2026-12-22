import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Check,
  Plus,
  Trash,
  WarningCircle,
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { DynamicFieldRenderer } from '../../components/DynamicFieldRenderer';
import type {
  ActionDecision,
  ActionProposalEntry,
  ConsultationResponse,
  CustomField,
  FieldAnswerValue,
  FormConfig,
  FundType,
  StrategicAlignmentEntry,
} from '../../types/schema';
import {
  formatAnswerValue,
  getActiveFieldsForBlock,
  getDecisionLabel,
  getStepLabel,
  getVisibleActionFields,
  isFieldMissing,
} from '../../utils/helpers';
import { Block4SummaryAndSign } from './Block4SummaryAndSign';

interface TypeformWizardProps {
  config: FormConfig;
  response: ConsultationResponse;
  statusMeta: { label: string; cls: string };
  onUpdateRespondent: (patch: Partial<ConsultationResponse['respondent']>) => void;
  onUpdateBlock1Answer: (fieldId: string, val: FieldAnswerValue) => void;
  onUpdateAlignments: (next: StrategicAlignmentEntry[]) => void;
  onUpdateBlock2Answer: (fieldId: string, val: FieldAnswerValue) => void;
  onUpdateActions: (next: ActionProposalEntry[]) => void;
  onUpdateBlock4Answer: (fieldId: string, val: FieldAnswerValue) => void;
  onConfirmSubmission: () => Promise<void>;
  onUploadSignedPdf: (file: File) => Promise<void>;
  isSaving: boolean;
  activeBlock: 1 | 2 | 3 | 4;
  onSyncBlock: (b: 1 | 2 | 3 | 4) => void;
}

type CardDef =
  | { id: string; block: 1; kind: 'welcome' }
  | { id: string; block: 1; kind: 'org' }
  | { id: string; block: 1; kind: 'contact' }
  | { id: string; block: 1; kind: 'b1_field'; field: CustomField }
  | { id: string; block: 2; kind: 'b2_oes' }
  | { id: string; block: 2; kind: 'b2_align'; alignmentId: string }
  | { id: string; block: 2; kind: 'b2_field'; field: CustomField }
  | { id: string; block: 3; kind: 'b3_actions' }
  | { id: string; block: 4; kind: 'b4_summary' };

const DECISION_ORDER: ActionDecision[] = ['mantener', 'modificar', 'nueva', 'eliminar'];

export const TypeformWizard: React.FC<TypeformWizardProps> = ({
  config,
  response,
  statusMeta,
  onUpdateRespondent,
  onUpdateBlock1Answer,
  onUpdateAlignments,
  onUpdateBlock2Answer,
  onUpdateActions,
  onUpdateBlock4Answer,
  onConfirmSubmission,
  onUploadSignedPdf,
  isSaving,
  activeBlock,
  onSyncBlock,
}) => {
  const b1Fields = useMemo(() => getActiveFieldsForBlock(config, 'block1'), [config]);
  const b2Fields = useMemo(() => getActiveFieldsForBlock(config, 'block2'), [config]);

  const cards = useMemo<CardDef[]>(() => {
    const list: CardDef[] = [
      { id: 'welcome', block: 1, kind: 'welcome' },
      { id: 'org', block: 1, kind: 'org' },
      { id: 'contact', block: 1, kind: 'contact' },
      ...b1Fields.map((field) => ({ id: `b1-${field.id}`, block: 1 as const, kind: 'b1_field' as const, field })),
      { id: 'b2-oes', block: 2, kind: 'b2_oes' },
      ...response.alignments.map((al) => ({
        id: `b2-al-${al.id}`,
        block: 2 as const,
        kind: 'b2_align' as const,
        alignmentId: al.id,
      })),
      ...b2Fields.map((field) => ({ id: `b2-${field.id}`, block: 2 as const, kind: 'b2_field' as const, field })),
      { id: 'b3-actions', block: 3, kind: 'b3_actions' },
      { id: 'b4-summary', block: 4, kind: 'b4_summary' },
    ];
    return list;
  }, [b1Fields, b2Fields, response.alignments]);

  const [cardIndex, setCardIndex] = useState(0);
  const [showError, setShowError] = useState(false);
  const [oeFundTab, setOeFundTab] = useState<FundType>(response.respondent.selectedFunds[0] || 'FEDER');

  // Estado local del asistente A -> B -> C del Paso 3
  const [actStep, setActStep] = useState<'a' | 'b' | 'c'>('a');
  const [fund, setFund] = useState<FundType>(response.respondent.selectedFunds[0] || 'FEDER');
  const [parentId, setParentId] = useState('');
  const [oeId, setOeId] = useState('');
  const [taId, setTaId] = useState('');
  const [decision, setDecision] = useState<ActionDecision>('mantener');
  const [fieldValues, setFieldValues] = useState<Record<string, FieldAnswerValue>>({});
  const [actError, setActError] = useState(false);

  const safeIdx = Math.min(cardIndex, Math.max(0, cards.length - 1));
  const currentCard = cards[safeIdx];
  const pct = Math.round(((safeIdx + 1) / Math.max(1, cards.length)) * 100);

  useEffect(() => {
    if (currentCard && currentCard.block !== activeBlock) {
      const targetIdx = cards.findIndex((c) => c.block === activeBlock);
      if (targetIdx >= 0) {
        setCardIndex(targetIdx);
        setShowError(false);
      }
    }
  }, [activeBlock, cards, currentCard]);

  const activeConsejerias = useMemo(() => config.consejerias.filter((c) => c.active), [config.consejerias]);
  const filteredCentros = useMemo(
    () =>
      response.respondent.consejeriaId
        ? config.centrosDirectivos.filter(
            (cd) => cd.active && cd.consejeriaId === response.respondent.consejeriaId,
          )
        : [],
    [config.centrosDirectivos, response.respondent.consejeriaId],
  );

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(cards.length - 1, nextIdx));
    setCardIndex(clamped);
    setShowError(false);
    onSyncBlock(cards[clamped].block);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const validateCurrent = (): boolean => {
    if (currentCard.kind === 'org') {
      return Boolean(
        response.respondent.consejeriaId &&
          response.respondent.centroDirectivoId &&
          (response.respondent.centroDirectivoId !== '__otro__' ||
            response.respondent.customCentroDirectivo?.trim()),
      );
    }
    if (currentCard.kind === 'contact') {
      return Boolean(
        response.respondent.contactName.trim() &&
          response.respondent.contactRole.trim() &&
          response.respondent.contactEmail.trim(),
      );
    }
    if (currentCard.kind === 'b1_field') {
      return !isFieldMissing(currentCard.field, response.block1Answers[currentCard.field.id]);
    }
    if (currentCard.kind === 'b2_field') {
      return !isFieldMissing(currentCard.field, response.block2Answers[currentCard.field.id]);
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrent()) {
      setShowError(true);
      return;
    }
    goTo(safeIdx + 1);
  };

  const handlePrev = () => goTo(safeIdx - 1);

  // Datos cascada Paso 3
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

  const selectedParent = parentOptions.find((p) => p.id === parentId) || parentOptions[0];
  const selectedOe = selectedParent?.oes.find((o) => o.id === oeId) || selectedParent?.oes[0];
  const activeTas = (selectedOe?.actionTypes || []).filter((t) => t.active);
  const selectedTa = activeTas.find((t) => t.id === taId) || activeTas[0];
  const visibleActFields = useMemo(() => getVisibleActionFields(config, decision), [config, decision]);

  const handleAddAction = () => {
    if (!selectedParent || !selectedOe) return;
    if (visibleActFields.some((f) => isFieldMissing(f, fieldValues[f.id]))) {
      setActError(true);
      return;
    }
    const entry: ActionProposalEntry = {
      id: crypto.randomUUID(),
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
    onUpdateActions([...response.actions, entry]);
    setFieldValues({});
    setActError(false);
    setActStep('a');
  };

  // En el paso final mostramos la vista completa de resumen y firma
  if (currentCard.kind === 'b4_summary') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-[var(--ja-muted)]">
          <span className="font-semibold text-[var(--ja-green-900)]">
            Modo pregunta a pregunta · Paso final ({safeIdx + 1} de {cards.length})
          </span>
          <span className="font-mono-code">100%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--ja-border)] overflow-hidden">
          <div className="h-full bg-[var(--ja-green-700)] transition-all" style={{ width: '100%' }} />
        </div>
        <Block4SummaryAndSign
          config={config}
          response={response}
          onUpdateBlock4Answer={onUpdateBlock4Answer}
          onGoToBlock={(b) => {
            const idx = cards.findIndex((c) => c.block === b);
            goTo(idx >= 0 ? idx : 0);
          }}
          onPrev={handlePrev}
          onConfirmSubmission={onConfirmSubmission}
          onUploadSignedPdf={onUploadSignedPdf}
          isSaving={isSaving}
          showValidationErrors={showError}
        />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5 py-2">
      {/* Barra de progreso limpia */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--ja-green-900)]">
            {currentCard.block}. {getStepLabel(config, currentCard.block)}
          </span>
          <span className="text-[var(--ja-muted)] tabular-nums">
            Tarjeta {safeIdx + 1} de {cards.length}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--ja-border)] overflow-hidden">
          <div
            className="h-full bg-[var(--ja-green-700)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Tarjeta enfocada estilo Typeform con estética oficial Junta */}
      <AnimatePresence mode="wait">
        <motion.section
          key={currentCard.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="ja-panel p-6 sm:p-8 space-y-6"
        >
          {currentCard.kind === 'welcome' && (
            <div className="space-y-5">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-[4px] ${statusMeta.cls}`}>
                  {statusMeta.label}
                </span>
                <span className="text-xs text-[var(--ja-muted)]">Pregunta a pregunta</span>
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-[28px] leading-tight text-[var(--ja-ink)]">
                {config.title.replace('2028-2034', '2028\u20112034')}
              </h1>
              <p className="text-[15.5px] text-[var(--ja-secondary)] leading-relaxed">
                {config.block1.introLead}
              </p>
              <div className="rounded-[8px] p-4 ja-badge-amber space-y-1">
                <div className="flex items-center gap-1.5 text-[13px] font-bold">
                  <WarningCircle size={16} weight="fill" />
                  Carácter provisional
                </div>
                <p className="text-[13px] leading-relaxed">{config.block1.provisionalNotice}</p>
              </div>
              {config.block1.referenceLinks.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[var(--ja-muted)]">Documentación de referencia</div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {config.block1.referenceLinks.map((l) => (
                      <a
                        key={l.id}
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--ja-green-700)] hover:underline"
                      >
                        <span>{l.title}</span>
                        <ArrowSquareOut size={13} />
                      </a>
                    ))}
                  </div>
                </div>
              )}
              <div className="pt-2">
                <button type="button" onClick={handleNext} className="ja-btn-primary">
                  Empezar consulta
                  <ArrowRight size={17} weight="bold" />
                </button>
              </div>
            </div>
          )}

          {currentCard.kind === 'org' && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="font-display font-bold text-xl text-[var(--ja-ink)]">
                  ¿A qué Consejería y Centro Directivo pertenece?
                </h2>
                <p className="text-sm text-[var(--ja-muted)]">
                  Los fondos FEDER / FSE+ se marcan automáticamente según el Anexo I.
                </p>
              </div>
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-sm font-semibold">Consejería *</label>
                  <select
                    className="ja-input"
                    value={response.respondent.consejeriaId}
                    onChange={(e) => {
                      const c = activeConsejerias.find((x) => x.id === e.target.value);
                      onUpdateRespondent({
                        consejeriaId: e.target.value,
                        consejeriaName: c?.name || '',
                        centroDirectivoId: '',
                        centroDirectivoName: '',
                        customCentroDirectivo: '',
                      });
                    }}
                  >
                    <option value="">Seleccione su Consejería</option>
                    {activeConsejerias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-sm font-semibold">Centro Directivo *</label>
                  <select
                    disabled={!response.respondent.consejeriaId}
                    className="ja-input"
                    value={response.respondent.centroDirectivoId}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__otro__') {
                        onUpdateRespondent({
                          centroDirectivoId: '__otro__',
                          centroDirectivoName: 'Otro Centro Directivo',
                          selectedFunds: ['FEDER'],
                        });
                        return;
                      }
                      const cd = config.centrosDirectivos.find((x) => x.id === val);
                      onUpdateRespondent({
                        centroDirectivoId: val,
                        centroDirectivoName: cd?.name || '',
                        customCentroDirectivo: '',
                        selectedFunds: cd?.funds.length ? [...cd.funds] : ['FEDER'],
                      });
                    }}
                  >
                    <option value="">
                      {response.respondent.consejeriaId
                        ? 'Seleccione su Centro Directivo'
                        : 'Elija primero una Consejería'}
                    </option>
                    {filteredCentros.map((cd) => (
                      <option key={cd.id} value={cd.id}>
                        {cd.name} ({cd.funds.join(' + ')})
                      </option>
                    ))}
                    <option value="__otro__">Otro Centro Directivo no listado</option>
                  </select>
                </div>
                {response.respondent.centroDirectivoId === '__otro__' && (
                  <input
                    type="text"
                    className="ja-input"
                    placeholder="Nombre del Centro Directivo"
                    value={response.respondent.customCentroDirectivo || ''}
                    onChange={(e) => onUpdateRespondent({ customCentroDirectivo: e.target.value })}
                  />
                )}
              </div>
              {showError && (
                <p className="text-sm font-medium" style={{ color: 'var(--ja-red-ink)' }}>
                  Seleccione Consejería y Centro Directivo para continuar.
                </p>
              )}
            </div>
          )}

          {currentCard.kind === 'contact' && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="font-display font-bold text-xl text-[var(--ja-ink)]">
                  ¿Quién cumplimenta esta consulta?
                </h2>
                <p className="text-sm text-[var(--ja-muted)]">
                  Estos datos figurarán en el PDF oficial preparado para firma electrónica.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-sm font-semibold">Nombre y apellidos *</label>
                  <input
                    type="text"
                    className="ja-input"
                    value={response.respondent.contactName}
                    onChange={(e) => onUpdateRespondent({ contactName: e.target.value })}
                    placeholder="Ej. Laura Pérez Gómez"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-sm font-semibold">Cargo o puesto *</label>
                  <input
                    type="text"
                    className="ja-input"
                    value={response.respondent.contactRole}
                    onChange={(e) => onUpdateRespondent({ contactRole: e.target.value })}
                    placeholder="Ej. Jefatura de Servicio"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-sm font-semibold">Correo oficial *</label>
                  <input
                    type="email"
                    className="ja-input"
                    value={response.respondent.contactEmail}
                    onChange={(e) => onUpdateRespondent({ contactEmail: e.target.value })}
                    placeholder="nombre@juntadeandalucia.es"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-sm font-semibold">Teléfono (opcional)</label>
                  <input
                    type="tel"
                    className="ja-input tabular-nums"
                    value={response.respondent.contactPhone || ''}
                    onChange={(e) => onUpdateRespondent({ contactPhone: e.target.value })}
                    placeholder="955 000 000"
                  />
                </div>
              </div>
              {showError && (
                <p className="text-sm font-medium" style={{ color: 'var(--ja-red-ink)' }}>
                  Complete nombre, cargo y correo oficial para continuar.
                </p>
              )}
            </div>
          )}

          {currentCard.kind === 'b1_field' && (
            <DynamicFieldRenderer
              field={currentCard.field}
              value={response.block1Answers[currentCard.field.id]}
              onChange={(val) => onUpdateBlock1Answer(currentCard.field.id, val)}
              showError={showError}
            />
          )}

          {currentCard.kind === 'b2_field' && (
            <DynamicFieldRenderer
              field={currentCard.field}
              value={response.block2Answers[currentCard.field.id]}
              onChange={(val) => onUpdateBlock2Answer(currentCard.field.id, val)}
              showError={showError}
            />
          )}

          {currentCard.kind === 'b2_oes' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="font-display font-bold text-xl text-[var(--ja-ink)]">
                  Marque los Objetivos Específicos que aplican a su órgano
                </h2>
                <p className="text-sm text-[var(--ja-muted)]">
                  {config.block2.introText}
                </p>
              </div>
              <div className="flex gap-2">
                {(['FEDER', 'FSE+'] as FundType[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setOeFundTab(f)}
                    className={`rounded-[6px] border px-3.5 py-1.5 text-sm font-semibold ${
                      oeFundTab === f
                        ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                        : 'bg-white border-[var(--ja-border-input)] text-[var(--ja-secondary)]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {(oeFundTab === 'FEDER' ? config.feder : config.fsePlus)
                  .filter((p) => p.active)
                  .flatMap((p) =>
                    p.specificObjectives
                      .filter((oe) => oe.active)
                      .map((oe) => {
                        const label = `${oe.code}. ${oe.name}`;
                        const parentLabel = `${p.code}. ${p.name}`;
                        const selected = response.alignments.some((a) => a.oeId === oe.id);
                        return (
                          <button
                            key={oe.id}
                            type="button"
                            onClick={() => {
                              if (selected) {
                                onUpdateAlignments(response.alignments.filter((a) => a.oeId !== oe.id));
                              } else {
                                onUpdateAlignments([
                                  ...response.alignments,
                                  {
                                    id: crypto.randomUUID(),
                                    fund: oeFundTab,
                                    parentId: p.id,
                                    parentLabel,
                                    oeId: oe.id,
                                    oeLabel: label,
                                    euStrategies: [],
                                    nationalInstruments: [],
                                    regionalInstruments: [],
                                  },
                                ]);
                              }
                            }}
                            className={`w-full flex items-center gap-3 rounded-[6px] border px-3.5 py-2.5 text-left text-sm ${
                              selected
                                ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] font-semibold'
                                : 'border-[var(--ja-border)] bg-white'
                            }`}
                          >
                            <span
                              className={`inline-flex h-4 w-4 items-center justify-center rounded-[3px] border shrink-0 ${
                                selected
                                  ? 'bg-[var(--ja-green-700)] border-[var(--ja-green-700)] text-white'
                                  : 'border-[#9aa8a0]'
                              }`}
                            >
                              {selected && <Check size={11} weight="bold" />}
                            </span>
                            <span>
                              <span className="text-[var(--ja-muted)] text-xs mr-1.5">[{p.code}]</span>
                              {label}
                            </span>
                          </button>
                        );
                      }),
                  )}
              </div>
            </div>
          )}

          {currentCard.kind === 'b2_align' && (() => {
            const al = response.alignments.find((a) => a.id === currentCard.alignmentId);
            if (!al) return null;
            const toggle = (key: 'euStrategies' | 'nationalInstruments' | 'regionalInstruments', name: string) => {
              onUpdateAlignments(
                response.alignments.map((item) => {
                  if (item.id !== al.id) return item;
                  const next = item[key].includes(name)
                    ? item[key].filter((x) => x !== name)
                    : [...item[key], name];
                  return { ...item, [key]: next };
                }),
              );
            };
            return (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[var(--ja-green-900)]">
                    [{al.fund}] {al.parentLabel}
                  </div>
                  <h2 className="font-display font-bold text-xl text-[var(--ja-ink)]">
                    Estrategias vinculadas a {al.oeLabel}
                  </h2>
                </div>
                {(
                  [
                    { key: 'euStrategies', title: 'Comisión Europea', level: 'eu' },
                    { key: 'nationalInstruments', title: 'Planificación nacional', level: 'national' },
                    { key: 'regionalInstruments', title: 'Planificación en Andalucía', level: 'regional' },
                  ] as const
                ).map((col) => (
                  <div key={col.key} className="space-y-1.5">
                    <div className="text-xs font-bold text-[var(--ja-secondary)]">{col.title}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {config.block2.strategies
                        .filter((s) => s.active && s.level === col.level)
                        .map((s) => {
                          const checked = al[col.key].includes(s.name);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => toggle(col.key, s.name)}
                              className={`rounded-[5px] border px-2.5 py-1.5 text-xs text-left transition ${
                                checked
                                  ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-green-900)] font-semibold'
                                  : 'border-[var(--ja-border)] bg-white text-[var(--ja-secondary)]'
                              }`}
                            >
                              {s.name}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          {currentCard.kind === 'b3_actions' && (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-xl text-[var(--ja-ink)]">
                    Revisión y propuesta de actuaciones
                  </h2>
                  <p className="text-sm text-[var(--ja-muted)] mt-0.5">
                    Añada tantas actuaciones como necesite (A → B → C) y luego pulse Siguiente.
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-[4px] ja-badge-green shrink-0 tabular-nums">
                  {response.actions.length} añadidas
                </span>
              </div>

              {actStep === 'a' && (
                <div className="space-y-3.5 rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4">
                  <div className="text-xs font-bold text-[var(--ja-green-900)]">A. Elija la línea del programa</div>
                  <div className="flex gap-2">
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
                        className={`rounded-[6px] border px-3 py-1 text-xs font-bold ${
                          fund === f
                            ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                            : 'bg-white border-[var(--ja-border-input)]'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <select
                    className="ja-input text-sm"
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
                  <select
                    className="ja-input text-sm"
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
                  <button type="button" onClick={() => setActStep('b')} className="ja-btn-primary py-2 text-sm">
                    Elegir qué proponer →
                  </button>
                </div>
              )}

              {actStep === 'b' && (
                <div className="space-y-3 rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4">
                  <div className="text-xs font-bold text-[var(--ja-green-900)]">
                    B. ¿Qué propone para {selectedOe?.code}. {selectedOe?.name}?
                  </div>
                  <div className="space-y-2">
                    {DECISION_ORDER.map((decKey) => {
                      const meta = config.block3.decisionDescriptions[decKey];
                      const active = decision === decKey;
                      return (
                        <button
                          key={decKey}
                          type="button"
                          onClick={() => {
                            setDecision(decKey);
                            if (decKey === 'nueva') setTaId('');
                          }}
                          className={`w-full rounded-[6px] border p-3 text-left transition ${
                            active
                              ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)]'
                              : 'border-[var(--ja-border)] bg-white'
                          }`}
                        >
                          <div className="text-sm font-bold text-[var(--ja-ink)]">{meta.label}</div>
                          <div className="text-xs text-[var(--ja-muted)]">{meta.description}</div>
                        </button>
                      );
                    })}
                  </div>
                  {decision !== 'nueva' && (
                    <select
                      className="ja-input text-sm"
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
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setActStep('a')} className="ja-btn-secondary text-xs">
                      Atrás
                    </button>
                    <button type="button" onClick={() => setActStep('c')} className="ja-btn-primary py-2 text-sm">
                      Completar detalle →
                    </button>
                  </div>
                </div>
              )}

              {actStep === 'c' && (
                <div className="space-y-4 rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4">
                  <div className="text-xs font-bold text-[var(--ja-green-900)]">
                    C. Detalle ({getDecisionLabel(config, decision)})
                  </div>
                  {visibleActFields.map((f) => (
                    <DynamicFieldRenderer
                      key={f.id}
                      field={f}
                      value={fieldValues[f.id]}
                      onChange={(val) => setFieldValues((prev) => ({ ...prev, [f.id]: val }))}
                      showError={actError && isFieldMissing(f, fieldValues[f.id])}
                    />
                  ))}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setActStep('b')} className="ja-btn-secondary text-xs">
                      Atrás
                    </button>
                    <button type="button" onClick={handleAddAction} className="ja-btn-primary py-2 text-sm">
                      <Plus size={15} weight="bold" /> Añadir actuación
                    </button>
                  </div>
                </div>
              )}

              {response.actions.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[var(--ja-border)]">
                  <div className="text-xs font-bold text-[var(--ja-muted)]">Actuaciones guardadas</div>
                  {response.actions.map((act) => (
                    <div
                      key={act.id}
                      className="rounded-[6px] border border-[var(--ja-border)] bg-white p-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-[var(--ja-green-900)] mr-1.5">
                          [{act.fund}] {getDecisionLabel(config, act.decision)}
                        </span>
                        <span className="text-[var(--ja-ink)] truncate">
                          {act.decision === 'nueva'
                            ? formatAnswerValue(act.fieldValues['fld-titulo-nueva'])
                            : act.taLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdateActions(response.actions.filter((x) => x.id !== act.id))}
                        className="p-1.5 rounded ja-badge-red shrink-0"
                      >
                        <Trash size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Navegación inferior de la tarjeta */}
          {currentCard.kind !== 'welcome' && (
            <div className="pt-4 border-t border-[var(--ja-border)] flex items-center justify-between gap-3">
              <button type="button" onClick={handlePrev} className="ja-btn-secondary">
                <ArrowLeft size={15} />
                Anterior
              </button>
              <button type="button" onClick={handleNext} className="ja-btn-primary">
                {safeIdx === cards.length - 2 ? 'Ver resumen y firmar' : 'Siguiente'}
                <ArrowRight size={16} weight="bold" />
              </button>
            </div>
          )}
        </motion.section>
      </AnimatePresence>
    </div>
  );
};
