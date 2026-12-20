import type { FormConfig } from '../types/schema';
import { ANEXO_I_CENTROS_DIRECTIVOS, ANEXO_I_CONSEJERIAS } from './anexoI';
import { ANEXO_II_FEDER, ANEXO_II_FSE_PLUS } from './anexoII';

export const DEFAULT_FORM_CONFIG: FormConfig = {
  version: 1,
  updatedAt: '2026-12-17T12:00:00.000Z',
  updatedBy: 'DGFE · Configuración inicial',
  changeNote: 'Versión inicial alineada con el Documento descriptivo inicial (Diciembre 2026)',
  status: 'piloto',
  presentationMode: 'steps',
  stepLabels: {
    block1: 'Identificación y contexto',
    block2: 'Alineación estratégica',
    block3: 'Revisión y propuestas',
    block4: 'Resumen y firma',
  },
  title: 'Consulta de Programación Fondos Europeos 2028-2034',
  subtitle:
    'Recopilación de necesidades de inversión, prioridades estratégicas y propuestas de actuación de las Consejerías gestoras FEDER y FSE+',
  organismo: 'Junta de Andalucía · Dirección General de Fondos Europeos (DGFE)',

  block1: {
    introHeading: 'Introducción al marco de programación 2028-2034',
    introLead:
      'La Dirección General de Fondos Europeos (DGFE) impulsa esta consulta para identificar de forma anticipada las necesidades de inversión, la alineación estratégica y las propuestas de continuidad, ajuste o nueva incorporación de actuaciones de las Consejerías gestoras de los programas FEDER y FSE+ 2021-2027.',
    pcnrSummary:
      'El próximo Marco Financiero Plurianual (MFP) 2028-2034 plantea una transformación estructural relevante en la arquitectura de los fondos europeos, destacando la propuesta de integrar los instrumentos de cohesión y desarrollo en un único Plan Nacional y Regional de Colaboración (PCNR) orientado a resultados, reformas e inversiones estratégicas.',
    provisionalNotice:
      'Carácter provisional de las propuestas reglamentarias: las propuestas de reglamentos europeos para el periodo 2028-2034 se encuentran actualmente en fase de negociación y aprobación en las instituciones de la Unión Europea. Esta consulta toma como referencia operativa la estructura vigente de los programas FEDER y FSE+ Andalucía 2021-2027.',
    referenceLinks: [
      {
        id: 'ref-mff-ec',
        title: 'Propuesta del Marco Financiero Plurianual (MFP) 2028-2034 — Comisión Europea',
        url: 'https://commission.europa.eu/strategy-and-policy/eu-budget/long-term-eu-budget_es',
        description: 'Orientaciones generales y propuestas presupuestarias de la Comisión Europea para el próximo periodo.',
        category: 'reglamento',
      },
      {
        id: 'ref-cohesion-regio',
        title: 'Política de Cohesión y reformas post-2027 (DG REGIO)',
        url: 'https://ec.europa.eu/regional_policy/home_es',
        description: 'Documentación técnica de referencia sobre prioridades de cohesión, competitividad territorial y transición verde.',
        category: 'reglamento',
      },
      {
        id: 'ref-fse-empl',
        title: 'Fondo Social Europeo Plus (FSE+) y Pilar Europeo de Derechos Sociales',
        url: 'https://ec.europa.eu/social/home.jsp?langId=es',
        description: 'Prioridades europeas en empleo, inclusión social, cualificaciones, empleo juvenil y garantía infantil.',
        category: 'estrategia',
      },
      {
        id: 'ref-dgfe-junta',
        title: 'Portal de Fondos Europeos — Junta de Andalucía (DGFE)',
        url: 'https://www.juntadeandalucia.es/organismos/economiahaciendayfondoseuropeos/areas/fondos-europeos.html',
        description: 'Programas operativos FEDER y FSE+ Andalucía 2021-2027 y documentación autonómica vigente.',
        category: 'junta',
      },
    ],
    milestones: [
      {
        id: 'hito-1',
        dateLabel: '12 de enero de 2027',
        title: 'Presentación del piloto de la herramienta online',
        description: 'Validación funcional con la DGFE y ajuste final de catálogos.',
        done: false,
      },
      {
        id: 'hito-2',
        dateLabel: '15 de enero de 2027',
        title: 'Lanzamiento de la consulta',
        description: 'Apertura oficial a los Centros Directivos de las Consejerías gestoras FEDER y FSE+.',
        done: false,
      },
      {
        id: 'hito-3',
        dateLabel: '10 de febrero de 2027',
        title: 'Cierre de la consulta',
        description: 'Fecha límite para el envío y firma electrónica de respuestas.',
        done: false,
      },
      {
        id: 'hito-4',
        dateLabel: '1 de marzo de 2027',
        title: 'Entrega del informe de resultados',
        description: 'Síntesis y dataset consolidado de necesidades y propuestas de Andalucía 2028-2034.',
        done: false,
      },
    ],
  },

  block2: {
    introText:
      'Para cada Objetivo Específico (OE) del periodo 2021-2027 en el que su Centro Directivo prevé impulsar actuaciones en 2028-2034, identifique la vinculación con las estrategias de la Comisión Europea y los instrumentos de planificación nacionales y regionales.',
    strategies: [
      // Estrategias de la Comisión Europea
      { id: 'eu-competitiveness-compass', level: 'eu', name: 'Brújula de la Competitividad de la UE (Competitiveness Compass)', active: true, order: 1 },
      { id: 'eu-clean-industrial-deal', level: 'eu', name: 'Pacto Industrial Limpio (Clean Industrial Deal)', active: true, order: 2 },
      { id: 'eu-green-deal', level: 'eu', name: 'Pacto Verde Europeo y Ley Europea del Clima', active: true, order: 3 },
      { id: 'eu-digital-decade', level: 'eu', name: 'Década Digital 2030 e Inteligencia Artificial', active: true, order: 4 },
      { id: 'eu-step', level: 'eu', name: 'Plataforma de Tecnologías Estratégicas para Europa (STEP)', active: true, order: 5 },
      { id: 'eu-social-rights', level: 'eu', name: 'Pilar Europeo de Derechos Sociales y Plan de Acción', active: true, order: 6 },
      { id: 'eu-union-of-skills', level: 'eu', name: 'Unión de las Capacidades (Union of Skills)', active: true, order: 7 },
      { id: 'eu-child-guarantee', level: 'eu', name: 'Garantía Infantil Europea', active: true, order: 8 },
      { id: 'eu-water-resilience', level: 'eu', name: 'Estrategia Europea de Resiliencia Hídrica', active: true, order: 9 },

      // Instrumentos de planificación nacionales
      { id: 'nat-espana-2050', level: 'national', name: 'Plan Nacional Integrado de Energía y Clima (PNIEC 2023-2030)', active: true, order: 1 },
      { id: 'nat-prtr-addenda', level: 'national', name: 'Plan de Recuperación, Transformación y Resiliencia (PRTR) y Adenda', active: true, order: 2 },
      { id: 'nat-ecti', level: 'national', name: 'Estrategia Española de Ciencia, Tecnología e Innovación (EECTI)', active: true, order: 3 },
      { id: 'nat-espana-digital', level: 'national', name: 'Agenda España Digital y Estrategia Nacional de IA', active: true, order: 4 },
      { id: 'nat-pacto-pobreza', level: 'national', name: 'Estrategia Nacional de Prevención y Lucha contra la Pobreza y Exclusión Social', active: true, order: 5 },
      { id: 'nat-garantia-juvenil', level: 'national', name: 'Plan Garantía Juvenil Plus y Estrategia Española de Apoyo Activo al Empleo', active: true, order: 6 },
      { id: 'nat-plan-hidrologico', level: 'national', name: 'Plan Hidrológico Nacional y Planes Hidrológicos de Demarcación', active: true, order: 7 },
      { id: 'nat-vivienda', level: 'national', name: 'Plan Estatal de Acceso a la Vivienda', active: true, order: 8 },

      // Instrumentos de planificación regionales (Andalucía)
      { id: 'reg-ris3', level: 'regional', name: 'Estrategia de Especialización Inteligente de Andalucía (S4 Andalucía)', active: true, order: 1 },
      { id: 'reg-eda', level: 'regional', name: 'Estrategia de Transformación Económica de Andalucía (ETEA)', active: true, order: 2 },
      { id: 'reg-eia-digital', level: 'regional', name: 'Estrategia Andaluza de Inteligencia Artificial y Capacitación Digital (ADA)', active: true, order: 3 },
      { id: 'reg-eaec', level: 'regional', name: 'Estrategia Andaluza de Economía Circular y Plan Andaluz de Acción por el Clima (PAAC)', active: true, order: 4 },
      { id: 'reg-agua-sequia', level: 'regional', name: 'Estrategia Andaluza de Sequía y Planes de Infraestructuras Hidráulicas', active: true, order: 5 },
      { id: 'reg-pitma', level: 'regional', name: 'Plan de Infraestructuras de Transporte y Movilidad de Andalucía (PITMA 2030)', active: true, order: 6 },
      { id: 'reg-crece', level: 'regional', name: 'Estrategia CRECE Industria / Plan Industrial de Andalucía', active: true, order: 7 },
      { id: 'reg-empleo-andalucia', level: 'regional', name: 'Estrategia Andaluza para el Empleo y Plan Estratégico de Formación Profesional', active: true, order: 8 },
      { id: 'reg-eracis', level: 'regional', name: 'Estrategia Regional Andaluza para la Cohesión e Inclusión Social (ERACIS+)', active: true, order: 9 },
      { id: 'reg-salud-vivienda', level: 'regional', name: 'Estrategia de Salud de Andalucía / Plan Vive en Andalucía', active: true, order: 10 },
    ],
  },

  block3: {
    introText:
      'Seleccione la estructura del programa 2021-2027 mediante desplegables jerárquicos (Objetivo Político / Prioridad -> Objetivo Específico -> Tipo de Actuación) e indique la decisión para el periodo 2028-2034 junto con la información adicional correspondiente.',
    decisionDescriptions: {
      eliminar: {
        label: '1. Eliminar',
        description: 'No continuar con la actuación en el nuevo periodo 2028-2034.',
      },
      mantener: {
        label: '2. Mantener sin modificaciones',
        description: 'Dar continuidad a la actuación en las mismas condiciones actuales.',
      },
      modificar: {
        label: '3. Mantener con modificaciones',
        description: 'Proponer cambios respecto a la actuación actual, especificando su alcance y justificación.',
      },
      nueva: {
        label: '4. Proponer una nueva actuación',
        description: 'Incorporar una nueva intervención relacionada con el Objetivo Específico seleccionado.',
      },
    },
  },

  block4: {
    introText:
      'Revise el resumen consolidado de sus respuestas antes de formalizar la consulta. Una vez confirmada, podrá descargar el documento PDF oficial preparado para su firma electrónica y la hoja Excel estructurada.',
    enableSignedPdfUpload: true,
    signatureInstructions:
      'Descargue el documento PDF definitivo, fírmelo electrónicamente con Autofirma / Port@firmas por la persona titular del Centro Directivo o responsable designado y adjunte el PDF firmado en esta misma pantalla (o remítalo según el procedimiento indicado por la DGFE).',
    deliveryInstructions:
      'La plataforma registra automáticamente un código de trazabilidad único y una huella SHA-256 que vinculan las respuestas guardadas, la exportación a Excel y el documento PDF generado para su firma.',
    pdfFooterNote:
      'Documento generado para la consulta preparatoria de los Fondos Europeos 2028-2034 · Dirección General de Fondos Europeos · Junta de Andalucía.',
  },

  consejerias: ANEXO_I_CONSEJERIAS,
  centrosDirectivos: ANEXO_I_CENTROS_DIRECTIVOS,
  feder: ANEXO_II_FEDER,
  fsePlus: ANEXO_II_FSE_PLUS,

  fields: [
    // Bloque 3 · Campos de cada actuación (configurables por Admin)
    {
      id: 'fld-titulo-nueva',
      block: 'block3_action',
      systemKey: 'titulo_nueva',
      label: 'Denominación propuesta para la nueva actuación',
      helpText: 'Indique un título claro y descriptivo de la nueva línea de actuación propuesta.',
      placeholder: 'Ej. Despliegue de gemelos digitales para gestión hídrica en regadíos',
      type: 'short_text',
      required: true,
      showWhenDecisions: ['nueva'],
      active: true,
      order: 1,
    },
    {
      id: 'fld-descripcion',
      block: 'block3_action',
      systemKey: 'descripcion',
      label: 'Descripción de la modificación o nueva actuación',
      helpText: 'Detalle el alcance operativo, tipología de beneficiarios y principales cambios respecto al periodo 2021-2027.',
      placeholder: 'Describa qué se propone modificar o incorporar...',
      type: 'long_text',
      required: true,
      showWhenDecisions: ['modificar', 'nueva'],
      active: true,
      order: 2,
    },
    {
      id: 'fld-necesidad',
      block: 'block3_action',
      systemKey: 'necesidad_inversion',
      label: 'Necesidad de inversión que pretende atender',
      helpText: 'Identifique la brecha territorial, déficit de equipamiento/servicio o reto estructural en Andalucía y, si es posible, una estimación orientativa de volumen de inversión.',
      placeholder: 'Ej. Déficit detectado, población/territorio objetivo y orden de magnitud inversora...',
      type: 'long_text',
      required: true,
      showWhenDecisions: ['modificar', 'nueva'],
      active: true,
      order: 3,
    },
    {
      id: 'fld-justificacion',
      block: 'block3_action',
      systemKey: 'justificacion',
      label: 'Justificación de la propuesta',
      helpText: 'Explique por qué resulta necesaria su inclusión o adaptación en el marco 2028-2034 y su encaje con los objetivos estratégicos.',
      placeholder: 'Argumente el impacto esperado, madurez administrativa o sinergia normativa...',
      type: 'long_text',
      required: true,
      showWhenDecisions: ['modificar', 'nueva'],
      active: true,
      order: 4,
    },
    {
      id: 'fld-motivo-eliminacion',
      block: 'block3_action',
      systemKey: 'motivo_eliminacion',
      label: 'Motivo de no continuidad (opcional)',
      helpText: 'Indique si la necesidad ya está cubierta, se integra en otra línea o finaliza su vigencia.',
      placeholder: 'Ej. Actuación completada en el marco 2021-2027 o absorbida por otra medida...',
      type: 'long_text',
      required: false,
      showWhenDecisions: ['eliminar'],
      active: true,
      order: 5,
    },
    {
      id: 'fld-observaciones-mantener',
      block: 'block3_action',
      systemKey: 'observaciones',
      label: 'Observaciones sobre continuidad y volumen estimado (opcional)',
      helpText: 'Puede señalar continuidad presupuestaria estimada o hitos clave para 2028-2034.',
      placeholder: 'Observaciones adicionales para la DGFE...',
      type: 'long_text',
      required: false,
      showWhenDecisions: ['mantener'],
      active: true,
      order: 6,
    },

    // Pregunta adicional de contexto en Bloque 1
    {
      id: 'fld-b1-madurez',
      block: 'block1',
      label: 'Grado de preparación previa de las necesidades en su Centro Directivo',
      helpText: 'Información orientativa para la planificación de la DGFE.',
      type: 'single_select',
      required: false,
      options: [
        'Contamos con diagnóstico y cartera preliminar de proyectos',
        'En fase de definición técnica con las unidades gestoras',
        'Fase inicial de identificación de necesidades',
      ],
      active: true,
      order: 1,
    },

    // Pregunta adicional de cierre en Bloque 4
    {
      id: 'fld-b4-observaciones-generales',
      block: 'block4',
      label: 'Observaciones generales o sinergias interadministrativas a destacar para la DGFE',
      helpText: 'Espacio abierto opcional para trasladar consideraciones transversales de su Centro Directivo.',
      placeholder: 'Ej. Coordinación requerida con otras Consejerías o instrumentos nacionales...',
      type: 'long_text',
      required: false,
      active: true,
      order: 1,
    },
  ],
};
