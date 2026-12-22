import type {
  ActionDecision,
  ConsultationResponse,
  CustomField,
  FieldAnswerValue,
  FormConfig,
  FundType,
  InstrumentStatus,
  PresentationMode,
  StrategicAlignmentEntry,
  StrategicChallengeEntry,
} from '../types/schema';

export const CURRENT_CONFIG_REVISION = 2;
export const NEW_ACTION_TA_VALUE = '__nueva__';
export const DEFAULT_DEADLINE_LABEL = '5 de febrero de 2027';

export const INSTRUMENT_STATUS_LABELS: Record<InstrumentStatus, string> = {
  vigente: 'Vigente',
  en_elaboracion: 'En elaboración',
  aprobacion_prevista: 'Con aprobación prevista',
};

export const INSTRUMENT_STATUS_OPTIONS: Array<{ value: InstrumentStatus; label: string }> = [
  { value: 'vigente', label: INSTRUMENT_STATUS_LABELS.vigente },
  { value: 'en_elaboracion', label: INSTRUMENT_STATUS_LABELS.en_elaboracion },
  { value: 'aprobacion_prevista', label: INSTRUMENT_STATUS_LABELS.aprobacion_prevista },
];

export const DECISION_LABELS: Record<ActionDecision, string> = {
  eliminar: '1. Eliminar',
  mantener: '2. Mantener sin modificaciones',
  modificar: '3. Mantener con modificaciones',
  nueva: '4. Proponer nueva actuación',
};

export const DEFAULT_STEP_LABELS = {
  block1: 'Identificación y contexto',
  block2: 'Alineación y retos',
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

export function getDeadlineLabel(config: FormConfig): string {
  return config.block1?.deadlineLabel?.trim() || DEFAULT_DEADLINE_LABEL;
}

export function getInstrumentStatusLabel(status: InstrumentStatus | string | undefined): string {
  if (status === 'vigente' || status === 'en_elaboracion' || status === 'aprobacion_prevista') {
    return INSTRUMENT_STATUS_LABELS[status];
  }
  return INSTRUMENT_STATUS_LABELS.vigente;
}

export function getDefaultFundsForConsejeria(config: FormConfig, consejeriaId: string): FundType[] {
  const cons = config.consejerias.find((c) => c.id === consejeriaId);
  if (cons?.funds && cons.funds.length > 0) {
    return [...cons.funds];
  }
  const fromCentros = new Set<FundType>();
  for (const cd of config.centrosDirectivos || []) {
    if (cd.consejeriaId === consejeriaId && cd.active) {
      for (const f of cd.funds || []) {
        fromCentros.add(f);
      }
    }
  }
  if (fromCentros.size > 0) {
    return (['FEDER', 'FSE+'] as FundType[]).filter((f) => fromCentros.has(f));
  }
  return ['FEDER'];
}

export function createEmptyChallenge(): StrategicChallengeEntry {
  const uid = () =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id: uid(),
    description: '',
    instruments: [
      {
        id: uid(),
        name: '',
        status: 'vigente',
      },
    ],
  };
}

/**
 * Devuelve los retos 2028-2034 de una alineación, adaptando borradores legacy
 * (que tenían regionalInstruments / otherInstruments sin array challenges).
 */
export function getAlignmentChallenges(al: StrategicAlignmentEntry): StrategicChallengeEntry[] {
  if (Array.isArray(al.challenges)) {
    return al.challenges;
  }
  const legacyInstruments = [
    ...(al.regionalInstruments || []),
    ...(al.otherInstruments ? [al.otherInstruments] : []),
  ]
    .map((s) => s.trim())
    .filter(Boolean);

  if (legacyInstruments.length === 0 && !al.notes?.trim()) {
    return [];
  }

  return [
    {
      id: `legacy-${al.id}`,
      description: al.notes?.trim() || 'Reto importado desde borrador anterior',
      instruments: legacyInstruments.map((name, idx) => ({
        id: `legacy-inst-${al.id}-${idx}`,
        name,
        status: 'vigente',
      })),
    },
  ];
}

export function formatEuroAmount(val: FieldAnswerValue | undefined): string {
  if (val === undefined || val === null || val === '') return '—';
  const num = typeof val === 'number' ? val : Number(String(val).replace(',', '.'));
  if (!Number.isFinite(num)) return String(val);
  return `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(num)} €`;
}

export function parseNumericAmount(val: FieldAnswerValue | undefined): number | null {
  if (val === undefined || val === null || val === '') return null;
  const num = typeof val === 'number' ? val : Number(String(val).replace(',', '.'));
  return Number.isFinite(num) ? num : null;
}

export function formatAnswerValue(val: FieldAnswerValue | undefined): string {
  if (val === undefined || val === null || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Sí' : 'No';
  if (Array.isArray(val)) return val.length ? val.join('; ') : '—';
  return String(val);
}

export function formatFieldAnswer(field: CustomField, val: FieldAnswerValue | undefined): string {
  if (field.systemKey === 'importe_estimado') {
    return formatEuroAmount(val);
  }
  return formatAnswerValue(val);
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

export function getEstimatedAmountField(config: FormConfig): CustomField | undefined {
  return config.fields.find((f) => f.systemKey === 'importe_estimado' || f.id === 'fld-importe-estimado');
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

export function buildRecoveryUrl(traceCode?: string, editToken?: string, baseUrl?: string): string {
  if (!traceCode || !editToken) return '';
  const origin =
    baseUrl !== undefined
      ? baseUrl.replace(/\/+$/, '')
      : typeof window !== 'undefined'
        ? window.location.origin
        : '';
  const basePath =
    baseUrl === undefined && typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const normalizedBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const path = `${normalizedBase}?trace=${encodeURIComponent(traceCode)}&token=${encodeURIComponent(editToken)}`;
  return origin ? `${origin}${path}` : path;
}

/**
 * Garantiza que incluso una configuración ya publicada (config/active-config.json)
 * anterior al 22/12/2026 adopte los cambios obligatorios sin romper personalizaciones del admin.
 */
export function normalizeFormConfig(raw: FormConfig): FormConfig {
  const isLegacyRevision = (raw.schemaRevision ?? 1) < CURRENT_CONFIG_REVISION;

  const replaceCentroText = (text: string): string =>
    text
      .replaceAll('la persona titular del Centro Directivo o responsable designado', 'la persona titular de la Viceconsejería correspondiente')
      .replaceAll('los Centros Directivos de las Consejerías', 'las Consejerías')
      .replaceAll('su Centro Directivo', 'su Consejería')
      .replaceAll('Centro Directivo', 'Consejería')
      .replaceAll('Centros Directivos', 'Consejerías');

  const consejerias = (raw.consejerias || []).map((c) => {
    if (c.funds && c.funds.length > 0) return c;
    const derived = getDefaultFundsForConsejeria(raw, c.id);
    return { ...c, funds: derived };
  });

  let fields = [...(raw.fields || [])];
  if (isLegacyRevision) {
    fields = fields.map((f) => ({
      ...f,
      label: replaceCentroText(f.label),
      helpText: f.helpText ? replaceCentroText(f.helpText) : f.helpText,
    }));
  }

  // Asegurar que el campo "Importe estimado (€)" existe en block3_action para todas las decisiones
  const hasImporte = fields.some((f) => f.systemKey === 'importe_estimado' || f.id === 'fld-importe-estimado');
  if (!hasImporte) {
    const maxB3Order = fields
      .filter((f) => f.block === 'block3_action')
      .reduce((max, f) => Math.max(max, f.order), 0);
    fields.push({
      id: 'fld-importe-estimado',
      block: 'block3_action',
      systemKey: 'importe_estimado',
      label: 'Importe estimado (€)',
      helpText: 'Estimación orientativa del volumen de inversión en euros para este tipo de actuación (campo numérico opcional).',
      placeholder: 'Ej. 1500000',
      type: 'number',
      required: false,
      active: true,
      order: maxB3Order + 1,
    });
  }

  const nextBlock1 = {
    ...raw.block1,
    deadlineLabel: raw.block1.deadlineLabel?.trim() || DEFAULT_DEADLINE_LABEL,
    milestones: isLegacyRevision ? [] : raw.block1.milestones || [],
  };

  const nextBlock2 = {
    ...raw.block2,
    introText:
      isLegacyRevision &&
      (raw.block2.introText.includes('Comisión Europea') || raw.block2.introText.includes('Centro Directivo'))
        ? 'Los Objetivos Específicos mostrados corresponden a la estructura del marco 2021-2027 únicamente como referencia orientativa. Para cada objetivo que aplique a su Consejería, formule uno o varios retos para el nuevo periodo 2028-2034 y vincúlelos de forma explícita con los instrumentos de planificación andaluces que los recogen.'
        : raw.block2.introText,
  };

  const nextBlock4 = {
    ...raw.block4,
    introText:
      isLegacyRevision && raw.block4.introText.includes('Excel')
        ? 'Revise todas sus respuestas antes de confirmar la consulta. Podrá corregir o quitar cualquier reto o actuación. Al confirmar se generará y descargará automáticamente el documento PDF oficial preparado para su firma electrónica.'
        : raw.block4.introText,
    signatureInstructions:
      isLegacyRevision && raw.block4.signatureInstructions.includes('Centro Directivo')
        ? 'El documento PDF generado debe ser firmado electrónicamente (Autofirma / Port@firmas) por la persona titular de la Viceconsejería correspondiente, aunque el formulario haya sido cumplimentado por otra persona de contacto. Una vez firmado, adjúntelo en esta misma pantalla.'
        : raw.block4.signatureInstructions,
    deliveryInstructions:
      isLegacyRevision && raw.block4.deliveryInstructions.includes('Excel')
        ? 'Al confirmar la consulta se registran automáticamente el código de trazabilidad, la fecha de registro, la huella SHA-256 y el enlace de recuperación, y se descarga automáticamente el documento PDF oficial listo para su firma.'
        : raw.block4.deliveryInstructions,
  };

  return {
    ...raw,
    schemaRevision: CURRENT_CONFIG_REVISION,
    stepLabels: raw.stepLabels
      ? {
          ...raw.stepLabels,
          block2:
            isLegacyRevision && raw.stepLabels.block2 === 'Alineación estratégica'
              ? DEFAULT_STEP_LABELS.block2
              : raw.stepLabels.block2,
        }
      : { ...DEFAULT_STEP_LABELS },
    block1: nextBlock1,
    block2: nextBlock2,
    block4: nextBlock4,
    consejerias,
    fields,
  };
}

/**
 * Normaliza borradores antiguos para que abran sin errores con el esquema actual.
 */
export function normalizeConsultationResponse(raw: ConsultationResponse): ConsultationResponse {
  return {
    ...raw,
    respondent: {
      consejeriaId: raw.respondent?.consejeriaId || '',
      consejeriaName: raw.respondent?.consejeriaName || '',
      centroDirectivoId: raw.respondent?.centroDirectivoId,
      centroDirectivoName: raw.respondent?.centroDirectivoName,
      customCentroDirectivo: raw.respondent?.customCentroDirectivo,
      selectedFunds:
        Array.isArray(raw.respondent?.selectedFunds) && raw.respondent.selectedFunds.length > 0
          ? raw.respondent.selectedFunds
          : ['FEDER'],
      contactName: raw.respondent?.contactName || '',
      contactRole: raw.respondent?.contactRole || '',
      contactEmail: raw.respondent?.contactEmail || '',
      contactPhone: raw.respondent?.contactPhone || '',
    },
    block1Answers: raw.block1Answers || {},
    block2Answers: raw.block2Answers || {},
    block4Answers: raw.block4Answers || {},
    alignments: (raw.alignments || []).map((al) => ({
      ...al,
      challenges: getAlignmentChallenges(al),
    })),
    actions: (raw.actions || []).map((act) => ({
      ...act,
      fieldValues: act.fieldValues || {},
    })),
  };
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
