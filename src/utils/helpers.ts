import type {
  ActionDecision,
  ConsultationResponse,
  CustomField,
  FieldAnswerValue,
  FormConfig,
  PresentationMode,
} from '../types/schema';

export const DECISION_LABELS: Record<ActionDecision, string> = {
  eliminar: '1. Eliminar',
  mantener: '2. Mantener sin modificaciones',
  modificar: '3. Mantener con modificaciones',
  nueva: '4. Proponer nueva actuación',
};

export const DEFAULT_STEP_LABELS = {
  block1: 'Identificación y contexto',
  block2: 'Alineación estratégica',
  block3: 'Revisión y propuestas',
  block4: 'Resumen y firma',
};

export function getDecisionLabel(config: FormConfig, decision: ActionDecision): string {
  return config.block3?.decisionDescriptions?.[decision]?.label?.trim() || DECISION_LABELS[decision];
}

export function getPresentationMode(config: FormConfig): PresentationMode {
  return config.presentationMode === 'typeform' ? 'typeform' : 'steps';
}

export function getStepLabel(config: FormConfig, step: 1 | 2 | 3 | 4): string {
  const key = `block${step}` as const;
  return config.stepLabels?.[key]?.trim() || DEFAULT_STEP_LABELS[key];
}

export function formatAnswerValue(val: FieldAnswerValue | undefined): string {
  if (val === undefined || val === null || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Sí' : 'No';
  if (Array.isArray(val)) return val.length ? val.join('; ') : '—';
  return String(val);
}

export function getActiveFieldsForBlock(config: FormConfig, block: CustomField['block']): CustomField[] {
  return [...config.fields]
    .filter((f) => f.active && f.block === block)
    .sort((a, b) => a.order - b.order);
}

export function getVisibleActionFields(config: FormConfig, decision: ActionDecision): CustomField[] {
  return getActiveFieldsForBlock(config, 'block3_action').filter(
    (f) => !f.showWhenDecisions || f.showWhenDecisions.length === 0 || f.showWhenDecisions.includes(decision),
  );
}

export function formatDateEs(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('es-ES', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function createEmptyResponse(config: FormConfig): ConsultationResponse {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    traceCode: '',
    editToken: '',
    status: 'borrador',
    createdAt: now,
    updatedAt: now,
    contentHash: '',
    configVersion: config.version,
    respondent: {
      consejeriaId: '',
      consejeriaName: '',
      centroDirectivoId: '',
      centroDirectivoName: '',
      selectedFunds: ['FEDER'],
      contactName: '',
      contactRole: '',
      contactEmail: '',
      contactPhone: '',
    },
    block1Answers: {},
    alignments: [],
    actions: [],
    block2Answers: {},
    block4Answers: {},
  };
}

export function isFieldMissing(field: CustomField, value: FieldAnswerValue | undefined): boolean {
  if (!field.required) return false;
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}
