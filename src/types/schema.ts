export type FundType = 'FEDER' | 'FSE+';

export type ActionDecision = 'eliminar' | 'mantener' | 'modificar' | 'nueva';

export type QuestionType =
  | 'short_text'
  | 'long_text'
  | 'single_select'
  | 'multi_select'
  | 'dropdown'
  | 'number'
  | 'scale'
  | 'yes_no'
  | 'date';

export type BlockKey = 'block1' | 'block2' | 'block3_action' | 'block4';

export type SystemFieldKey =
  | 'titulo_nueva'
  | 'descripcion'
  | 'necesidad_inversion'
  | 'justificacion'
  | 'motivo_eliminacion'
  | 'observaciones'
  | 'importe_estimado';

export interface CustomField {
  id: string;
  block: BlockKey;
  label: string;
  helpText?: string;
  placeholder?: string;
  type: QuestionType;
  required: boolean;
  options?: string[];
  /** Solo aplica cuando block === 'block3_action'. Si está vacío o undefined, aplica a todas las decisiones. */
  showWhenDecisions?: ActionDecision[];
  active: boolean;
  order: number;
  systemKey?: SystemFieldKey;
}

export interface ConsejeriaItem {
  id: string;
  name: string;
  funds?: FundType[];
  active: boolean;
}

export interface CentroDirectivoItem {
  id: string;
  name: string;
  consejeriaId: string;
  funds: FundType[];
  active: boolean;
}

export interface ActionTypeItem {
  id: string;
  code: string;
  name: string;
  active: boolean;
}

export interface SpecificObjectiveItem {
  id: string;
  code: string;
  name: string;
  active: boolean;
  actionTypes: ActionTypeItem[];
}

export interface ObjectivePoliticoItem {
  id: string;
  code: string;
  name: string;
  active: boolean;
  specificObjectives: SpecificObjectiveItem[];
}

export interface PriorityItem {
  id: string;
  code: string;
  name: string;
  active: boolean;
  specificObjectives: SpecificObjectiveItem[];
}

export type StrategyLevel = 'eu' | 'national' | 'regional';

export interface StrategyCatalogItem {
  id: string;
  level: StrategyLevel;
  name: string;
  description?: string;
  active: boolean;
  order: number;
}

export interface ReferenceLink {
  id: string;
  title: string;
  url: string;
  description: string;
  category: 'reglamento' | 'estrategia' | 'junta';
}

export interface MilestoneItem {
  id: string;
  dateLabel: string;
  title: string;
  description?: string;
  done?: boolean;
}

export type ConsultationStatus = 'piloto' | 'abierta' | 'cerrada';

export type PresentationMode = 'steps' | 'typeform';

export interface StepLabelsConfig {
  block1: string;
  block2: string;
  block3: string;
  block4: string;
}

export type InstrumentStatus = 'vigente' | 'en_elaboracion' | 'aprobacion_prevista';

export interface RegionalInstrumentEntry {
  id: string;
  name: string;
  status: InstrumentStatus;
}

export interface StrategicChallengeEntry {
  id: string;
  description: string;
  instruments: RegionalInstrumentEntry[];
}

export interface FormConfig {
  version: number;
  schemaRevision?: number;
  updatedAt: string;
  updatedBy: string;
  changeNote?: string;
  status: ConsultationStatus;
  presentationMode?: PresentationMode;
  stepLabels?: StepLabelsConfig;
  title: string;
  subtitle: string;
  organismo: string;
  block1: {
    introHeading: string;
    introLead: string;
    pcnrSummary: string;
    provisionalNotice: string;
    deadlineLabel?: string;
    referenceLinks: ReferenceLink[];
    milestones: MilestoneItem[];
  };
  block2: {
    introText: string;
    strategies: StrategyCatalogItem[];
  };
  block3: {
    introText: string;
    decisionDescriptions: Record<ActionDecision, { label: string; description: string }>;
  };
  block4: {
    introText: string;
    enableSignedPdfUpload: boolean;
    signatureInstructions: string;
    deliveryInstructions: string;
    pdfFooterNote: string;
  };
  consejerias: ConsejeriaItem[];
  centrosDirectivos: CentroDirectivoItem[];
  feder: ObjectivePoliticoItem[];
  fsePlus: PriorityItem[];
  fields: CustomField[];
}

export interface StrategicAlignmentEntry {
  id: string;
  fund: FundType;
  parentId: string;
  parentLabel: string;
  oeId: string;
  oeLabel: string;
  /** Retos 2028-2034 vinculados explícitamente a instrumentos andaluces (acuerdo 22/12/2026) */
  challenges?: StrategicChallengeEntry[];
  /** Campos legacy mantenidos como opcionales para retrocompatibilidad con borradores antiguos */
  euStrategies?: string[];
  nationalInstruments?: string[];
  regionalInstruments?: string[];
  otherInstruments?: string;
  notes?: string;
}

export interface ActionProposalEntry {
  id: string;
  fund: FundType;
  parentId: string;
  parentLabel: string;
  oeId: string;
  oeLabel: string;
  taId?: string;
  taLabel?: string;
  decision: ActionDecision;
  fieldValues: Record<string, string | number | boolean | string[]>;
  updatedAt: string;
}

export interface RespondentInfo {
  consejeriaId: string;
  consejeriaName: string;
  /** Campos legacy mantenidos como opcionales para retrocompatibilidad con borradores antiguos */
  centroDirectivoId?: string;
  centroDirectivoName?: string;
  customCentroDirectivo?: string;
  selectedFunds: FundType[];
  contactName: string;
  contactRole: string;
  contactEmail: string;
  contactPhone?: string;
}

export type ResponseStatus = 'borrador' | 'enviada' | 'firmada';

export interface SignedPdfMetadata {
  filename: string;
  uploadedAt: string;
  sizeBytes: number;
  pathname: string;
}

export type FieldAnswerValue = string | number | boolean | string[];

export interface ConsultationResponse {
  id: string;
  traceCode: string;
  editToken: string;
  status: ResponseStatus;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  contentHash: string;
  configVersion: number;
  isDemo?: boolean;
  respondent: RespondentInfo;
  block1Answers: Record<string, FieldAnswerValue>;
  alignments: StrategicAlignmentEntry[];
  actions: ActionProposalEntry[];
  block2Answers: Record<string, FieldAnswerValue>;
  block4Answers: Record<string, FieldAnswerValue>;
  signedPdf?: SignedPdfMetadata;
}

export interface ConfigHistorySummary {
  pathname: string;
  version: number;
  updatedAt: string;
  updatedBy: string;
  changeNote?: string;
}

export interface AdminUserPublic {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}
