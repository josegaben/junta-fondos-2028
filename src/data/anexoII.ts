import type { ObjectivePoliticoItem, PriorityItem } from '../types/schema';

export const ANEXO_II_FEDER: ObjectivePoliticoItem[] = [
  {
    id: 'feder-op1',
    code: '1',
    name: 'Una Europa más competitiva e inteligente',
    active: true,
    specificObjectives: [
      {
        id: 'feder-oe1.1',
        code: '1.1',
        name: 'I+D+I',
        active: true,
        actionTypes: [
          { id: 'feder-oe1.1-A', code: 'A', name: 'Impulso de las actividades de investigación e innovación.', active: true },
          { id: 'feder-oe1.1-B', code: 'B', name: 'Transferencia y aplicación de conocimiento orientada al mercado.', active: true },
          { id: 'feder-oe1.1-C', code: 'C', name: 'Colaboración y cooperación para la innovación de Andalucía.', active: true },
          { id: 'feder-oe1.1-D', code: 'D', name: 'Instrumento financiero de apoyo a las actividades y proyectos de investigación, desarrollo o innovación.', active: true },
        ],
      },
      {
        id: 'feder-oe1.2',
        code: '1.2',
        name: 'Digitalización',
        active: true,
        actionTypes: [
          { id: 'feder-oe1.2-A', code: 'A', name: 'Transformación digital para una mayor eficacia de los servicios públicos.', active: true },
          { id: 'feder-oe1.2-B', code: 'B', name: 'Adaptación de la Administración hacia la digitalización de la información.', active: true },
          { id: 'feder-oe1.2-C', code: 'C', name: 'Adopción de tecnologías y modelos de negocios apoyados en TIC.', active: true },
          { id: 'feder-oe1.2-D', code: 'D', name: 'Garantizar la ciberseguridad y protección de datos.', active: true },
          { id: 'feder-oe1.2-E', code: 'E', name: 'Infraestructuras de telecomunicaciones y tecnológicas.', active: true },
          { id: 'feder-oe1.2-F', code: 'F', name: 'Instrumento financiero de apoyo a la digitalización.', active: true },
        ],
      },
      {
        id: 'feder-oe1.3',
        code: '1.3',
        name: 'Pymes',
        active: true,
        actionTypes: [
          { id: 'feder-oe1.3-A', code: 'A', name: 'Fomento del emprendimiento.', active: true },
          { id: 'feder-oe1.3-B', code: 'B', name: 'Fomento del crecimiento, la competitividad y la consolidación de las pymes.', active: true },
          { id: 'feder-oe1.3-C', code: 'C', name: 'Fomento de un entorno de cooperación en el tejido empresarial andaluz.', active: true },
          { id: 'feder-oe1.3-D', code: 'D', name: 'Apoyo a la internacionalización de la economía andaluza.', active: true },
          { id: 'feder-oe1.3-E', code: 'E', name: 'Instrumentos financieros para la competitividad de las pymes andaluzas.', active: true },
        ],
      },
      {
        id: 'feder-oe1.6',
        code: '1.6',
        name: 'STEP',
        active: true,
        actionTypes: [
          { id: 'feder-oe1.6-A', code: 'A', name: 'Centro de desarrollo e innovación en microelectrónica.', active: true },
          { id: 'feder-oe1.6-B', code: 'B', name: 'Construcción de la infraestructura científico-técnica IFMIF-DONES.', active: true },
          { id: 'feder-oe1.6-C', code: 'C', name: 'Desarrollo del proyecto Smart-TOKAMAK.', active: true },
        ],
      },
    ],
  },
  {
    id: 'feder-op2',
    code: '2',
    name: 'Una Europa más verde',
    active: true,
    specificObjectives: [
      {
        id: 'feder-oe2.1',
        code: '2.1',
        name: 'Eficiencia energética',
        active: true,
        actionTypes: [
          { id: 'feder-oe2.1-A', code: 'A', name: 'Mayor eficiencia energética en infraestructuras y edificios públicos.', active: true },
          { id: 'feder-oe2.1-B', code: 'B', name: 'Mayor eficiencia energética en parque inmobiliario residencial público.', active: true },
          { id: 'feder-oe2.1-C', code: 'C', name: 'Mayor eficiencia energética en parque inmobiliario residencial privado.', active: true },
          { id: 'feder-oe2.1-D', code: 'D', name: 'Mejora de la eficiencia energética en el desarrollo de proyectos empresariales.', active: true },
          { id: 'feder-oe2.1-E', code: 'E', name: 'Oficinas locales para la transición energética.', active: true },
        ],
      },
      {
        id: 'feder-oe2.2',
        code: '2.2',
        name: 'Energía renovable',
        active: true,
        actionTypes: [
          { id: 'feder-oe2.2-A', code: 'A', name: 'Despliegue de capacidades de generación de energía renovable en el ámbito público.', active: true },
          { id: 'feder-oe2.2-B', code: 'B', name: 'Despliegue de capacidades de generación de energía renovable en el ámbito privado.', active: true },
          { id: 'feder-oe2.2-C', code: 'C', name: 'Apoyo a las tecnologías de EERR no implementadas en el mercado.', active: true },
        ],
      },
      {
        id: 'feder-oe2.3',
        code: '2.3',
        name: 'Sistema Energía',
        active: true,
        actionTypes: [
          { id: 'feder-oe2.3-A', code: 'A', name: 'Despliegue de redes de distribución y soluciones de almacenamiento de energía inteligentes.', active: true },
        ],
      },
      {
        id: 'feder-oe2.4',
        code: '2.4',
        name: 'Riesgos',
        active: true,
        actionTypes: [
          { id: 'feder-oe2.4-A', code: 'A', name: 'Medidas de mejora de las capacidades y conocimiento para la mitigación y adaptación frente al cambio climático y la prevención de riesgos y gestión de catástrofes naturales.', active: true },
          { id: 'feder-oe2.4-B', code: 'B', name: 'Medidas para la mejora de la prevención y gestión de riesgos y daños asociados a los incendios.', active: true },
          { id: 'feder-oe2.4-C', code: 'C', name: 'Medidas de adaptación al cambio climático y prevención y gestión de catástrofes vinculadas al agua.', active: true },
          { id: 'feder-oe2.4-D', code: 'D', name: 'Medidas de fomento de la capacidad de sumidero y la reducción de gases de efecto invernadero.', active: true },
        ],
      },
      {
        id: 'feder-oe2.5',
        code: '2.5',
        name: 'Agua',
        active: true,
        actionTypes: [
          { id: 'feder-oe2.5-A', code: 'A', name: 'Fomento de la gestión eficiente e integral de los recursos hídricos.', active: true },
          { id: 'feder-oe2.5-B', code: 'B', name: 'Seguimiento, control y mejora de la calidad de las aguas.', active: true },
          { id: 'feder-oe2.5-C', code: 'C', name: 'Desarrollo de alternativas sostenibles y eficientes a la sobreexplotación de las aguas.', active: true },
          { id: 'feder-oe2.5-D', code: 'D', name: 'Inversión en la recogida y el tratamiento de las aguas residuales.', active: true },
        ],
      },
      {
        id: 'feder-oe2.6',
        code: '2.6',
        name: 'Economía circular',
        active: true,
        actionTypes: [
          { id: 'feder-oe2.6-A', code: 'A', name: 'Fomentar la transición hacia una economía circular de los residuos.', active: true },
        ],
      },
      {
        id: 'feder-oe2.7',
        code: '2.7',
        name: 'Biodiversidad',
        active: true,
        actionTypes: [
          { id: 'feder-oe2.7-A', code: 'A', name: 'Promoción de la sostenibilidad y de los valores ambientales.', active: true },
          { id: 'feder-oe2.7-B', code: 'B', name: 'Medidas de reducción de la contaminación.', active: true },
        ],
      },
      {
        id: 'feder-oe2.8',
        code: '2.8',
        name: 'Movilidad urbana',
        active: true,
        actionTypes: [
          { id: 'feder-oe2.8-A', code: 'A', name: 'Impulso a la planificación para una movilidad urbana y metropolitana sostenible.', active: true },
          { id: 'feder-oe2.8-B', code: 'B', name: 'Mejora de la movilidad metropolitana a través de las infraestructuras viarias.', active: true },
          { id: 'feder-oe2.8-C', code: 'C', name: 'Mejora de la movilidad metropolitana a través de las infraestructuras ferroviarias.', active: true },
          { id: 'feder-oe2.8-D', code: 'D', name: 'Fomento de la movilidad con combustibles alternativos y de la electromovilidad.', active: true },
          { id: 'feder-oe2.8-E', code: 'E', name: 'Fomento de la movilidad activa.', active: true },
        ],
      },
      {
        id: 'feder-oe2.9',
        code: '2.9',
        name: 'STEP',
        active: true,
        actionTypes: [
          { id: 'feder-oe2.9-A', code: 'A', name: 'Recuperación de pasivos ambientales a través de la regeneración de aguas ácidas de mina (RECUP).', active: true },
        ],
      },
    ],
  },
  {
    id: 'feder-op3',
    code: '3',
    name: 'Una Europa más conectada, mejorando la movilidad',
    active: true,
    specificObjectives: [
      {
        id: 'feder-oe3.1',
        code: '3.1',
        name: 'Movilidad RTE-T',
        active: true,
        actionTypes: [
          { id: 'feder-oe3.1-A', code: 'A', name: 'Accesibilidad ferroviaria a los nodos de la RTE-T.', active: true },
        ],
      },
      {
        id: 'feder-oe3.2',
        code: '3.2',
        name: 'Movilidad no RTE-T',
        active: true,
        actionTypes: [
          { id: 'feder-oe3.2-A', code: 'A', name: 'Actuaciones sobre carreteras para fomentar la digitalización y la mejora de la seguridad vial.', active: true },
          { id: 'feder-oe3.2-B', code: 'B', name: 'Mejora y optimización de los servicios de movilidad interurbana.', active: true },
          { id: 'feder-oe3.2-C', code: 'C', name: 'Desarrollo de la Red Logística de Andalucía.', active: true },
        ],
      },
      {
        id: 'feder-oe3.3',
        code: '3.3',
        name: 'Infraestructuras de defensa resilientes',
        active: true,
        actionTypes: [
          { id: 'feder-oe3.3-A', code: 'A', name: 'Base logística del Ejército de Tierra en Córdoba.', active: true },
          { id: 'feder-oe3.3-B', code: 'B', name: 'Mejora del acceso viario a la Base Naval de Rota.', active: true },
        ],
      },
    ],
  },
  {
    id: 'feder-op4',
    code: '4',
    name: 'Una Europa más social e inclusiva',
    active: true,
    specificObjectives: [
      {
        id: 'feder-oe4.2',
        code: '4.2',
        name: 'Educación',
        active: true,
        actionTypes: [
          { id: 'feder-oe4.2-A', code: 'A', name: 'Infraestructuras educativas y equipamiento para la enseñanza escolar (infantil, primaria, secundaria, bachillerato, E.D.).', active: true },
          { id: 'feder-oe4.2-B', code: 'B', name: 'Infraestructuras educativas y equipamiento para las enseñanzas profesionalizantes.', active: true },
        ],
      },
      {
        id: 'feder-oe4.3',
        code: '4.3',
        name: 'Inclusión',
        active: true,
        actionTypes: [
          { id: 'feder-oe4.3-A', code: 'A', name: 'Renovación, rehabilitación y regeneración de áreas urbanas desfavorecidas.', active: true },
        ],
      },
      {
        id: 'feder-oe4.5',
        code: '4.5',
        name: 'Sanidad',
        active: true,
        actionTypes: [
          { id: 'feder-oe4.5-A', code: 'A', name: 'Actuaciones de mejora de las infraestructuras y equipamientos sanitarios en atención primaria.', active: true },
          { id: 'feder-oe4.5-B', code: 'B', name: 'Actuaciones de mejora de las infraestructuras y equipamientos sanitarios hospitalarios.', active: true },
          { id: 'feder-oe4.5-C', code: 'C', name: 'Inversiones tecnológicas sanitarias.', active: true },
        ],
      },
      {
        id: 'feder-oe4.6',
        code: '4.6',
        name: 'Cultura y Turismo',
        active: true,
        actionTypes: [
          { id: 'feder-oe4.6-A', code: 'A', name: 'Promover la sostenibilidad del turismo, a través de su patrimonio cultural.', active: true },
          { id: 'feder-oe4.6-B', code: 'B', name: 'Actuaciones para la protección, conservación, rehabilitación y difusión del patrimonio cultural.', active: true },
          { id: 'feder-oe4.6-C', code: 'C', name: 'Actuaciones para la construcción y mejora de infraestructuras y equipamientos culturales.', active: true },
          { id: 'feder-oe4.6-D', code: 'D', name: 'Actuaciones para el fomento del uso público en espacios naturales.', active: true },
        ],
      },
    ],
  },
];

export const ANEXO_II_FSE_PLUS: PriorityItem[] = [
  {
    id: 'fse-p1',
    code: '1',
    name: 'Empleo, adaptabilidad, emprendimiento y economía social.',
    active: true,
    specificObjectives: [
      {
        id: 'fse-p1-oe4.1',
        code: '4.1',
        name: 'Acceso al empleo y activación',
        active: true,
        actionTypes: [
          { id: 'fse-p1-oe4.1-A', code: 'A', name: 'Apoyo y ayudas al autoempleo y la creación de empresas.', active: true },
          { id: 'fse-p1-oe4.1-B', code: 'B', name: 'Medidas para la creación de empleo estable en Economía Social.', active: true },
          { id: 'fse-p1-oe4.1-C', code: 'C', name: 'Contratación de personal investigador en su etapa postdoctoral y de personal de apoyo a la I+D.', active: true },
          { id: 'fse-p1-oe4.1-D', code: 'D', name: 'Fomento de la estabilidad laboral para favorecer una plena integración en el mercado de trabajo.', active: true },
          { id: 'fse-p1-oe4.1-E', code: 'E', name: 'Programa de activación para la mejora de la empleabilidad de colectivos vulnerables.', active: true },
        ],
      },
      {
        id: 'fse-p1-oe4.2',
        code: '4.2',
        name: 'Instituciones y servicios del mercado de trabajo',
        active: true,
        actionTypes: [
          { id: 'fse-p1-oe4.2-A', code: 'A', name: 'Actuaciones Implantación de enfoques integrados.', active: true },
          { id: 'fse-p1-oe4.2-B', code: 'B', name: 'Medidas para la mejora de la intermediación laboral.', active: true },
          { id: 'fse-p1-oe4.2-C', code: 'C', name: 'Alianzas con empresas.', active: true },
        ],
      },
      {
        id: 'fse-p1-oe4.3',
        code: '4.3',
        name: 'Participación equilibrada entre hombres y mujeres en el mercado de trabajo',
        active: true,
        actionTypes: [
          { id: 'fse-p1-oe4.3-A', code: 'A', name: 'Conciliación laboral para la promoción de la igualdad de género en el ámbito del trabajo autónomo.', active: true },
        ],
      },
    ],
  },
  {
    id: 'fse-p2',
    code: '2',
    name: 'Inclusión social y lucha contra la pobreza',
    active: true,
    specificObjectives: [
      {
        id: 'fse-p2-oe4.10',
        code: '4.10',
        name: 'Integración socioeconómica de las comunidades marginadas, como la población romaní',
        active: true,
        actionTypes: [
          { id: 'fse-p2-oe4.10-A', code: 'A', name: 'Programa socioeducativo dirigido a jóvenes gitanos.', active: true },
        ],
      },
      {
        id: 'fse-p2-oe4.11',
        code: '4.11',
        name: 'Igualdad y oportunidad del acceso a unos servicios de calidad, sostenibles y asequibles',
        active: true,
        actionTypes: [
          { id: 'fse-p2-oe4.11-A', code: 'A', name: 'Medidas de mejora y modernización del sistema de protección social, incluyendo servicios sociales.', active: true },
          { id: 'fse-p2-oe4.11-B', code: 'B', name: 'Desarrollo de servicios de apoyo comunitarios para la desinstitucionalización de las personas.', active: true },
        ],
      },
      {
        id: 'fse-p2-oe4.12',
        code: '4.12',
        name: 'Integración social de las personas en riesgo de pobreza o exclusión social, en particular niños/as',
        active: true,
        actionTypes: [
          { id: 'fse-p2-oe4.12-A', code: 'A', name: 'Medidas para la inserción sociolaboral de personas que carezcan de apoyo familiar, de vivienda y de los recursos personales, laborales, sociales y económicos necesarios para llevar una vida independiente.', active: true },
          { id: 'fse-p2-oe4.12-B', code: 'B', name: 'Medidas de integración social e inclusión para jóvenes vulnerables (tutelados y extutelados).', active: true },
        ],
      },
      {
        id: 'fse-p2-oe4.8',
        code: '4.8',
        name: 'Inclusión activa y empleabilidad de grupos desfavorecidos',
        active: true,
        actionTypes: [
          { id: 'fse-p2-oe4.8-A', code: 'A', name: 'Desarrollo de estrategias locales para la elaboración de itinerarios de inclusión sociolaboral para colectivos en riesgo de exclusión en zonas desfavorecidas (ERACIS).', active: true },
          { id: 'fse-p2-oe4.8-B', code: 'B', name: 'Proyectos integrales de empleabilidad para la inserción laboral de colectivos vulnerables.', active: true },
          { id: 'fse-p2-oe4.8-C', code: 'C', name: 'Acciones de mejora de la empleabilidad en mujeres pertenecientes a colectivos vulnerables.', active: true },
          { id: 'fse-p2-oe4.8-D', code: 'D', name: 'Incentivos a la contratación de grupos vulnerables.', active: true },
        ],
      },
      {
        id: 'fse-p2-oe4.9',
        code: '4.9',
        name: 'Integración socioeconómica de los nacionales de terceros países, incluidos migrantes',
        active: true,
        actionTypes: [
          { id: 'fse-p2-oe4.9-A', code: 'A', name: 'Desarrollo de itinerarios de inserción laboral y social para personas jóvenes migrantes.', active: true },
        ],
      },
    ],
  },
  {
    id: 'fse-p3',
    code: '3',
    name: 'Educación y formación',
    active: true,
    specificObjectives: [
      {
        id: 'fse-p3-oe4.5',
        code: '4.5',
        name: 'Calidad, eficacia, inclusividad y pertinencia de los sistemas de educación y de formación',
        active: true,
        actionTypes: [
          { id: 'fse-p3-oe4.5-A', code: 'A', name: 'Internacionalización de la educación no universitaria.', active: true },
          { id: 'fse-p3-oe4.5-B', code: 'B', name: 'Impulso de la formación profesional para su adaptación a las necesidades del mercado laboral.', active: true },
          { id: 'fse-p3-oe4.5-C', code: 'C', name: 'Medidas de impulso y mejora de la calidad de la Formación Profesional Dual.', active: true },
          { id: 'fse-p3-oe4.5-D', code: 'D', name: 'Acciones de formación del profesorado de todos los niveles educativos no universitarios.', active: true },
        ],
      },
      {
        id: 'fse-p3-oe4.6',
        code: '4.6',
        name: 'Igualdad de acceso a una educación y una formación de calidad e inclusivas',
        active: true,
        actionTypes: [
          { id: 'fse-p3-oe4.6-A', code: 'A', name: 'Actuaciones de prevención del abandono escolar.', active: true },
          { id: 'fse-p3-oe4.6-B', code: 'B', name: 'Orientación educativa y profesional en el ámbito educativo.', active: true },
        ],
      },
      {
        id: 'fse-p3-oe4.7',
        code: '4.7',
        name: 'Aprendizaje permanente',
        active: true,
        actionTypes: [
          { id: 'fse-p3-oe4.7-A', code: 'A', name: 'Acciones de refuerzo de la educación a lo largo de la vida.', active: true },
          { id: 'fse-p3-oe4.7-B', code: 'B', name: 'Procedimientos de evaluación y acreditación de competencias profesionales.', active: true },
        ],
      },
    ],
  },
  {
    id: 'fse-p5',
    code: '5',
    name: 'Empleo juvenil',
    active: true,
    specificObjectives: [
      {
        id: 'fse-p5-oe4.1',
        code: '4.1',
        name: 'Acceso al empleo y activación',
        active: true,
        actionTypes: [
          { id: 'fse-p5-oe4.1-A', code: 'A', name: 'Medidas de activación y movilidad para el empleo juvenil. Iniciativa Alma.', active: true },
          { id: 'fse-p5-oe4.1-B', code: 'B', name: 'Programa de activación para el empleo de jóvenes menores de 30 años.', active: true },
          { id: 'fse-p5-oe4.1-C', code: 'C', name: 'Orientación profesional y oportunidades de empleo para jóvenes.', active: true },
          { id: 'fse-p5-oe4.1-D', code: 'D', name: 'Fomento del Empleo para personas jóvenes investigadoras y personal de apoyo a I+D.', active: true },
        ],
      },
    ],
  },
  {
    id: 'fse-p7',
    code: '7',
    name: 'Garantía infantil',
    active: true,
    specificObjectives: [
      {
        id: 'fse-p7-oe4.12',
        code: '4.12',
        name: 'Integración social de las personas en riesgo de pobreza o exclusión social, en particular niños/as',
        active: true,
        actionTypes: [
          { id: 'fse-p7-oe4.12-A', code: 'A', name: 'Atención socioeducativa en Zonas con Necesidades de Transformación Social (ZNTS).', active: true },
          { id: 'fse-p7-oe4.12-B', code: 'B', name: 'Servicios de apoyo educativo.', active: true },
        ],
      },
    ],
  },
];
