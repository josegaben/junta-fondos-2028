import type { ConsultationResponse } from '../types/schema';

export function buildDemoResponses(configVersion: number): ConsultationResponse[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'demo-edu-apae',
      traceCode: 'DGFE-2028-20270112-EDU1',
      editToken: 'demo-token-edu-apae-01',
      status: 'firmada',
      createdAt: '2026-12-16T09:15:00.000Z',
      updatedAt: now,
      submittedAt: '2026-12-16T11:40:00.000Z',
      contentHash: '9e2a4b7c18d054e1f6a92c4017d8b3e245c7a901b2d3e4f5061728394a5b6c7d',
      configVersion,
      isDemo: true,
      respondent: {
        consejeriaId: 'cons-educacion',
        consejeriaName: 'Consejería de Educación',
        centroDirectivoId: 'cd-edu-apae',
        centroDirectivoName: 'Agencia Pública Andaluza de Educación',
        selectedFunds: ['FEDER', 'FSE+'],
        contactName: 'María del Carmen Morales Ruiz',
        contactRole: 'Jefa de Servicio de Planificación de Infraestructuras y Programas Europeos',
        contactEmail: 'mcarmen.morales.demo@juntadeandalucia.es',
        contactPhone: '955 000 112',
      },
      block1Answers: {
        'fld-b1-madurez': 'Contamos con diagnóstico y cartera preliminar de proyectos',
      },
      alignments: [
        {
          id: 'al-demo-1',
          fund: 'FEDER',
          parentId: 'feder-op4',
          parentLabel: '4. Una Europa más social e inclusiva',
          oeId: 'feder-oe4.2',
          oeLabel: '4.2. Educación',
          euStrategies: ['Pilar Europeo de Derechos Sociales y Plan de Acción', 'Unión de las Capacidades (Union of Skills)'],
          nationalInstruments: ['Plan Nacional Integrado de Energía y Clima (PNIEC 2023-2030)'],
          regionalInstruments: ['Estrategia Andaluza para el Empleo y Plan Estratégico de Formación Profesional'],
          notes: 'Vinculación directa con la modernización de centros de Formación Profesional y climatización sostenible.',
        },
        {
          id: 'al-demo-2',
          fund: 'FSE+',
          parentId: 'fse-p3',
          parentLabel: '3. Educación y formación',
          oeId: 'fse-p3-oe4.5',
          oeLabel: '4.5. Calidad, eficacia, inclusividad y pertinencia de los sistemas de educación y de formación',
          euStrategies: ['Unión de las Capacidades (Union of Skills)'],
          nationalInstruments: ['Plan Garantía Juvenil Plus y Estrategia Española de Apoyo Activo al Empleo'],
          regionalInstruments: ['Estrategia Andaluza para el Empleo y Plan Estratégico de Formación Profesional'],
          notes: 'Refuerzo de ciclos de FP Dual en sectores estratégicos andaluces.',
        },
      ],
      actions: [
        {
          id: 'act-demo-1',
          fund: 'FEDER',
          parentId: 'feder-op4',
          parentLabel: '4. Una Europa más social e inclusiva',
          oeId: 'feder-oe4.2',
          oeLabel: '4.2. Educación',
          taId: 'feder-oe4.2-B',
          taLabel: 'B. Infraestructuras educativas y equipamiento para las enseñanzas profesionalizantes.',
          decision: 'modificar',
          fieldValues: {
            'fld-descripcion':
              'Ampliar el alcance para incorporar aulas de tecnología aplicada, talleres de robótica/IA y eficiencia energética integral en centros integrados de FP.',
            'fld-necesidad':
              'Adecuación de 45 centros públicos de FP en áreas industriales y rurales de Andalucía (estimación orientativa: 62 M EUR).',
            'fld-justificacion':
              'Alineación con la demanda de perfiles STEM y transición verde del tejido productivo andaluz en el marco PCNR 2028-2034.',
          },
          updatedAt: now,
        },
        {
          id: 'act-demo-2',
          fund: 'FSE+',
          parentId: 'fse-p3',
          parentLabel: '3. Educación y formación',
          oeId: 'fse-p3-oe4.5',
          oeLabel: '4.5. Calidad, eficacia, inclusividad y pertinencia de los sistemas de educación y de formación',
          taId: 'fse-p3-oe4.5-C',
          taLabel: 'C. Medidas de impulso y mejora de la calidad de la Formación Profesional Dual.',
          decision: 'mantener',
          fieldValues: {
            'fld-observaciones-mantener': 'Continuidad prioritaria manteniendo el esquema actual de apoyo a tutores y centros.',
          },
          updatedAt: now,
        },
      ],
      block2Answers: {},
      block4Answers: {
        'fld-b4-observaciones-generales': 'Se sugiere coordinar las inversiones de equipamiento FP con los planes de cualificación FSE+.',
      },
    },
    {
      id: 'demo-agr-agua',
      traceCode: 'DGFE-2028-20270112-AGR2',
      editToken: 'demo-token-agr-agua-02',
      status: 'enviada',
      createdAt: '2026-12-16T12:10:00.000Z',
      updatedAt: now,
      submittedAt: '2026-12-16T14:25:00.000Z',
      contentHash: '4d12f8a3c9e07124ab883012f67e19c4b02918374655aabbccddeeff00112233',
      configVersion,
      isDemo: true,
      respondent: {
        consejeriaId: 'cons-agricultura',
        consejeriaName: 'Consejería de Agricultura, Pesca, Agua y Desarrollo Rural',
        centroDirectivoId: 'cd-agr-dg-agua',
        centroDirectivoName: 'Dirección General de Infraestructuras del Agua',
        selectedFunds: ['FEDER'],
        contactName: 'Antonio Jesús Serrano López',
        contactRole: 'Coordinador de Planificación Hidráulica',
        contactEmail: 'aj.serrano.demo@juntadeandalucia.es',
      },
      block1Answers: {
        'fld-b1-madurez': 'Contamos con diagnóstico y cartera preliminar de proyectos',
      },
      alignments: [
        {
          id: 'al-demo-3',
          fund: 'FEDER',
          parentId: 'feder-op2',
          parentLabel: '2. Una Europa más verde',
          oeId: 'feder-oe2.5',
          oeLabel: '2.5. Agua',
          euStrategies: ['Estrategia Europea de Resiliencia Hídrica', 'Pacto Verde Europeo y Ley Europea del Clima'],
          nationalInstruments: ['Plan Hidrológico Nacional y Planes Hidrológicos de Demarcación'],
          regionalInstruments: ['Estrategia Andaluza de Sequía y Planes de Infraestructuras Hidráulicas'],
          notes: 'Prioridad absoluta en reutilización de aguas regeneradas y digitalización de redes.',
        },
      ],
      actions: [
        {
          id: 'act-demo-3',
          fund: 'FEDER',
          parentId: 'feder-op2',
          parentLabel: '2. Una Europa más verde',
          oeId: 'feder-oe2.5',
          oeLabel: '2.5. Agua',
          taId: 'feder-oe2.5-C',
          taLabel: 'C. Desarrollo de alternativas sostenibles y eficientes a la sobreexplotación de las aguas.',
          decision: 'nueva',
          fieldValues: {
            'fld-titulo-nueva': 'Red andaluza de infraestructuras terciarias para aguas regeneradas y desalación eficiente',
            'fld-descripcion':
              'Construcción y modernización de estaciones regeneradoras con alimentación fotovoltaica y conducciones de distribución en zonas con estrés hídrico severo.',
            'fld-necesidad':
              'Reducción de extracciones en masas de agua subterráneas sobreexplotadas en las cuencas mediterráneas y Guadalquivir (estimación: 185 M EUR).',
            'fld-justificacion':
              'Garantizar resiliencia hídrica estructural ante sequías prolongadas cumpliendo las directivas marco europeas de agua.',
          },
          updatedAt: now,
        },
      ],
      block2Answers: {},
      block4Answers: {},
    },
    {
      id: 'demo-emp-jovenes',
      traceCode: 'DGFE-2028-20270112-EMP3',
      editToken: 'demo-token-emp-joven-03',
      status: 'borrador',
      createdAt: '2026-12-17T08:30:00.000Z',
      updatedAt: now,
      contentHash: '7a8b9c0d1e2f3a4b5c6d7e8f90112233445566778899aabbccddeeff00998877',
      configVersion,
      isDemo: true,
      respondent: {
        consejeriaId: 'cons-empleo',
        consejeriaName: 'Consejería de Empleo, Empresa y Trabajo Autónomo',
        centroDirectivoId: 'cd-emp-dg-incentivos',
        centroDirectivoName: 'Dirección General de Incentivos para el Empleo',
        selectedFunds: ['FSE+'],
        contactName: 'Lucía Fernández Delgado',
        contactRole: 'Jefa de Servicio de Programas FSE+',
        contactEmail: 'lucia.fernandez.demo@juntadeandalucia.es',
      },
      block1Answers: {
        'fld-b1-madurez': 'En fase de definición técnica con las unidades gestoras',
      },
      alignments: [
        {
          id: 'al-demo-4',
          fund: 'FSE+',
          parentId: 'fse-p5',
          parentLabel: '5. Empleo juvenil',
          oeId: 'fse-p5-oe4.1',
          oeLabel: '4.1. Acceso al empleo y activación',
          euStrategies: ['Pilar Europeo de Derechos Sociales y Plan de Acción', 'Unión de las Capacidades (Union of Skills)'],
          nationalInstruments: ['Plan Garantía Juvenil Plus y Estrategia Española de Apoyo Activo al Empleo'],
          regionalInstruments: ['Estrategia Andaluza para el Empleo y Plan Estratégico de Formación Profesional'],
        },
      ],
      actions: [
        {
          id: 'act-demo-4',
          fund: 'FSE+',
          parentId: 'fse-p5',
          parentLabel: '5. Empleo juvenil',
          oeId: 'fse-p5-oe4.1',
          oeLabel: '4.1. Acceso al empleo y activación',
          taId: 'fse-p5-oe4.1-B',
          taLabel: 'B. Programa de activación para el empleo de jóvenes menores de 30 años.',
          decision: 'modificar',
          fieldValues: {
            'fld-descripcion': 'Integrar microcredenciales digitales y transición ecológica dentro de los itinerarios juveniles.',
            'fld-necesidad': 'Reducir el desempleo juvenil en municipios de menor dinamismo económico (estimación: 95 M EUR).',
            'fld-justificacion': 'Mejora la tasa de inserción estable a los 6 meses según evaluaciones del periodo 2021-2027.',
          },
          updatedAt: now,
        },
      ],
      block2Answers: {},
      block4Answers: {},
    },
  ];
}

export function buildPresentationExampleResponse(configVersion: number): ConsultationResponse {
  const now = new Date().toISOString();
  return {
    id: 'demo-presentacion-educacion',
    traceCode: 'DGFE-2028-DEMO-EDU1',
    editToken: 'demo-preview-token',
    status: 'enviada',
    createdAt: '2026-12-22T09:00:00.000Z',
    updatedAt: now,
    submittedAt: now,
    contentHash: '9e2a4b7c18d054e1f6a92c4017d8b3e245c7a901b2d3e4f5061728394a5b6c7d',
    configVersion,
    isDemo: true,
    respondent: {
      consejeriaId: 'cons-educacion',
      consejeriaName: 'Consejería de Educación',
      centroDirectivoId: 'cd-edu-apae',
      centroDirectivoName: 'Agencia Pública Andaluza de Educación',
      selectedFunds: ['FEDER', 'FSE+'],
      contactName: 'María del Carmen Morales Ruiz',
      contactRole: 'Jefa de Servicio de Planificación de Infraestructuras y Programas Europeos',
      contactEmail: 'mcarmen.morales.demo@juntadeandalucia.es',
      contactPhone: '955 000 112',
    },
    block1Answers: {
      'fld-b1-madurez': 'Contamos con diagnóstico y cartera preliminar de proyectos',
    },
    alignments: [
      {
        id: 'al-pres-1',
        fund: 'FEDER',
        parentId: 'feder-op4',
        parentLabel: '4. Una Europa más social e inclusiva',
        oeId: 'feder-oe4.2',
        oeLabel: '4.2. Educación',
        euStrategies: [
          'Pilar Europeo de Derechos Sociales y Plan de Acción',
          'Unión de las Capacidades (Union of Skills)',
        ],
        nationalInstruments: ['Plan Nacional Integrado de Energía y Clima (PNIEC 2023-2030)'],
        regionalInstruments: [
          'Estrategia Andaluza para el Empleo y Plan Estratégico de Formación Profesional',
        ],
        notes:
          'Vinculación directa con la modernización de centros de Formación Profesional y climatización sostenible.',
      },
      {
        id: 'al-pres-2',
        fund: 'FSE+',
        parentId: 'fse-p3',
        parentLabel: '3. Educación y formación',
        oeId: 'fse-p3-oe4.5',
        oeLabel:
          '4.5. Calidad, eficacia, inclusividad y pertinencia de los sistemas de educación y de formación',
        euStrategies: ['Unión de las Capacidades (Union of Skills)'],
        nationalInstruments: [
          'Plan Garantía Juvenil Plus y Estrategia Española de Apoyo Activo al Empleo',
        ],
        regionalInstruments: [
          'Estrategia Andaluza para el Empleo y Plan Estratégico de Formación Profesional',
        ],
        notes: 'Refuerzo de ciclos de FP Dual en sectores estratégicos andaluces.',
      },
    ],
    actions: [
      {
        id: 'act-pres-1',
        fund: 'FEDER',
        parentId: 'feder-op4',
        parentLabel: '4. Una Europa más social e inclusiva',
        oeId: 'feder-oe4.2',
        oeLabel: '4.2. Educación',
        taId: 'feder-oe4.2-B',
        taLabel:
          'B. Infraestructuras educativas y equipamiento para las enseñanzas profesionalizantes.',
        decision: 'modificar',
        fieldValues: {
          'fld-descripcion':
            'Ampliar el alcance para incorporar aulas de tecnología aplicada, talleres de robótica/IA y eficiencia energética integral en centros integrados de FP.',
          'fld-necesidad':
            'Adecuación de 45 centros públicos de FP en áreas industriales y rurales de Andalucía (estimación orientativa: 62 M EUR).',
          'fld-justificacion':
            'Alineación con la demanda de perfiles STEM y transición verde del tejido productivo andaluz en el marco PCNR 2028-2034.',
        },
        updatedAt: now,
      },
      {
        id: 'act-pres-2',
        fund: 'FEDER',
        parentId: 'feder-op4',
        parentLabel: '4. Una Europa más social e inclusiva',
        oeId: 'feder-oe4.2',
        oeLabel: '4.2. Educación',
        decision: 'nueva',
        fieldValues: {
          'fld-titulo-nueva':
            'Centros públicos de referencia en climatización bioclimática y eficiencia energética escolar',
          'fld-descripcion':
            'Programa integral de rehabilitación pasiva, sombreado vegetal, aerotermia y autoconsumo fotovoltaico en centros educativos públicos situados en zonas de alta vulnerabilidad climática.',
          'fld-necesidad':
            'Acondicionamiento bioclimático prioritario en aproximadamente 180 centros de infantil, primaria y secundaria (estimación orientativa: 88 M EUR).',
          'fld-justificacion':
            'Reduce el estrés térmico en el alumnado, disminuye el consumo energético y complementa los objetivos de descarbonización del PNIEC y el PAAC.',
        },
        updatedAt: now,
      },
      {
        id: 'act-pres-3',
        fund: 'FSE+',
        parentId: 'fse-p3',
        parentLabel: '3. Educación y formación',
        oeId: 'fse-p3-oe4.5',
        oeLabel:
          '4.5. Calidad, eficacia, inclusividad y pertinencia de los sistemas de educación y de formación',
        taId: 'fse-p3-oe4.5-C',
        taLabel:
          'C. Medidas de impulso y mejora de la calidad de la Formación Profesional Dual.',
        decision: 'mantener',
        fieldValues: {
          'fld-observaciones-mantener':
            'Continuidad prioritaria manteniendo el esquema actual de apoyo a tutores, prospección empresarial y centros públicos de FP Dual.',
        },
        updatedAt: now,
      },
      {
        id: 'act-pres-4',
        fund: 'FSE+',
        parentId: 'fse-p3',
        parentLabel: '3. Educación y formación',
        oeId: 'fse-p3-oe4.5',
        oeLabel:
          '4.5. Calidad, eficacia, inclusividad y pertinencia de los sistemas de educación y de formación',
        taId: 'fse-p3-oe4.5-A',
        taLabel: 'A. Internacionalización de la educación no universitaria.',
        decision: 'eliminar',
        fieldValues: {
          'fld-motivo-eliminacion':
            'Línea suficientemente cubierta a través del programa Erasmus+ 2028-2034, evitando duplicidad de financiación y liberando recursos FSE+ para inserción y FP Dual.',
        },
        updatedAt: now,
      },
    ],
    block2Answers: {},
    block4Answers: {
      'fld-b4-observaciones-generales':
        'Se sugiere coordinar las inversiones FEDER en equipamiento y climatización de centros con los itinerarios de cualificación y FP Dual cofinanciados por FSE+.',
    },
  };
}
