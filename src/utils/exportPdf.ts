import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ActionDecision, ConsultationResponse, FormConfig } from '../types/schema';
import {
  buildRecoveryUrl,
  formatDateEs,
  formatFieldAnswer,
  getActiveFieldsForBlock,
  getAlignmentChallenges,
  getDecisionLabel,
  getInstrumentStatusLabel,
  getVisibleActionFields,
} from './helpers';

type JsPdfWithAutoTable = jsPDF & {
  lastAutoTable?: { finalY: number };
};

// Paleta exacta del documento oficial DGFE
const JA_GREEN: [number, number, number] = [0, 122, 51];        // #007A33
const JA_GREEN_LIGHT: [number, number, number] = [56, 142, 60]; // #388E3C
const JA_LIME: [number, number, number] = [197, 217, 45];       // #C5D92D
const JA_SAGE: [number, number, number] = [217, 234, 211];      // #D9EAD3
const JA_GRAY_BOX: [number, number, number] = [242, 242, 242];  // #F2F2F2
const JA_CREAM: [number, number, number] = [253, 242, 208];     // #FDF2D0
const JA_BORDER: [number, number, number] = [196, 196, 196];    // #C4C4C4
const JA_INK: [number, number, number] = [26, 26, 26];          // #1A1A1A
const JA_MUTED: [number, number, number] = [90, 100, 94];

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_L = 20;
const MARGIN_R = 20;
const MARGIN_TOP = 32;
const MARGIN_BOTTOM = 22;
const CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R; // 170 mm

function sanitizePdfText(raw: string | undefined | null): string {
  if (!raw) return '';
  return String(raw)
    .replaceAll('\u2011', '-')
    .replaceAll('(€)', '(EUR)')
    .replaceAll(' €', ' EUR')
    .replaceAll('€', 'EUR')
    .replaceAll('→', '->')
    .replaceAll('✓', 'OK')
    .replaceAll('✔', 'OK')
    .replaceAll('•', '-')
    .replaceAll('–', '-')
    .replaceAll('—', '-')
    .replaceAll('“', '"')
    .replaceAll('”', '"')
    .replaceAll('‘', "'")
    .replaceAll('’', "'")
    .replaceAll('«', '"')
    .replaceAll('»', '"');
}

function drawJuntaMark(
  doc: JsPdfWithAutoTable,
  centerX: number,
  topY: number,
  scale: number,
  variant: 'white' | 'green',
): void {
  const fill: [number, number, number] = variant === 'white' ? [255, 255, 255] : JA_GREEN;
  const cutout: [number, number, number] = variant === 'white' ? JA_GREEN : [255, 255, 255];
  const labelColor: [number, number, number] = variant === 'white' ? [255, 255, 255] : JA_INK;

  const w = 13.2 * scale;
  const h = 11.4 * scale;

  doc.setFillColor(...fill);
  doc.triangle(centerX, topY, centerX - w / 2, topY + h, centerX + w / 2, topY + h, 'F');

  doc.setFillColor(...cutout);
  doc.triangle(
    centerX,
    topY + 3.2 * scale,
    centerX - 1.9 * scale,
    topY + 7.4 * scale,
    centerX + 1.9 * scale,
    topY + 7.4 * scale,
    'F',
  );

  doc.triangle(
    centerX,
    topY + 7.6 * scale,
    centerX - 3.6 * scale,
    topY + h + 0.15,
    centerX + 3.6 * scale,
    topY + h + 0.15,
    'F',
  );

  doc.setTextColor(...labelColor);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2 * scale);
  doc.text('Junta de Andalucía', centerX, topY + h + 3.8 * scale, { align: 'center' });
}

function getStatusLabel(status: ConsultationResponse['status']): string {
  if (status === 'firmada') return 'Firmada electrónicamente';
  if (status === 'enviada') return 'Confirmada (pendiente de firma electrónica)';
  return 'Borrador en revisión';
}

function ensureSpace(doc: JsPdfWithAutoTable, y: number, needed: number): number {
  if (y + needed > PAGE_H - MARGIN_BOTTOM) {
    doc.addPage();
    return MARGIN_TOP;
  }
  return y;
}

function addNumberedHeading(doc: JsPdfWithAutoTable, y: number, text: string): number {
  y = ensureSpace(doc, y, 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(...JA_GREEN);
  doc.text(sanitizePdfText(text), MARGIN_L, y);
  return y + 7;
}

function addSageBlockBand(doc: JsPdfWithAutoTable, y: number, title: string): number {
  y = ensureSpace(doc, y, 22);
  doc.setFillColor(...JA_SAGE);
  doc.rect(MARGIN_L, y, CONTENT_W, 7.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(...JA_INK);
  doc.text(sanitizePdfText(title), MARGIN_L + 3, y + 4.9);
  return y + 10.5;
}

function drawCoverPage(
  doc: JsPdfWithAutoTable,
  response: ConsultationResponse,
  config: FormConfig,
): void {
  doc.setFillColor(...JA_GREEN);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

  doc.setFillColor(...JA_GREEN_LIGHT);
  doc.triangle(0, 0, 108, 0, 0, 212, 'F');

  doc.setFillColor(255, 255, 255);
  doc.lines(
    [
      [31, -62],
      [95, 147],
      [-126, 0],
    ],
    0,
    212,
    [1, 1],
    'F',
    true,
  );

  const tx = 61;
  const maxW = PAGE_W - tx - 16;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(21);
  doc.text(
    sanitizePdfText('Trabajos preparatorios de la\nprogramación de los fondos\neuropeos 2028-2034'),
    tx,
    88,
    { lineHeightFactor: 1.2 },
  );

  doc.setFontSize(11.8);
  const subLines = doc.splitTextToSize(
    sanitizePdfText(
      'Recopilación de información de las Consejerías de la Junta de Andalucía gestoras de los programas FEDER y FSE+ 2021-2027',
    ),
    maxW,
  );
  doc.text(subLines, tx, 123, { lineHeightFactor: 1.32 });

  const accentY = 123 + subLines.length * 5.5 + 7;
  doc.setTextColor(...JA_LIME);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    sanitizePdfText(
      response.isDemo
        ? 'Documento de respuesta a la consulta (Ejemplo)'
        : 'Documento de respuesta a la consulta preparatoria',
    ),
    tx,
    accentY,
  );

  const metaY = accentY + 11;
  const consejeria = response.respondent.consejeriaName || 'Consejería pendiente de identificar';
  const fondos = response.respondent.selectedFunds.join(' y ') || '—';
  const trace = response.traceCode || 'BORRADOR-LOCAL';
  const fecha = formatDateEs(response.submittedAt || response.updatedAt);

  doc.setDrawColor(145, 196, 160);
  doc.setLineWidth(0.3);
  doc.line(tx, metaY - 4, PAGE_W - 22, metaY - 4);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  const cLines = doc.splitTextToSize(sanitizePdfText(consejeria), maxW);
  doc.text(cLines, tx, metaY + 2);

  let my = metaY + 2 + cLines.length * 4.8 + 3;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(230, 245, 234);
  doc.text(sanitizePdfText(`Ámbito: ${fondos}`), tx, my);
  my += 4.5;
  doc.text(sanitizePdfText(`Estado: ${getStatusLabel(response.status)}`), tx, my);
  my += 4.5;
  doc.text(sanitizePdfText(`Código de trazabilidad: ${trace}`), tx, my);
  my += 4.5;
  doc.text(sanitizePdfText(`Fecha: ${fecha}  |  Versión cuestionario: v${config.version}`), tx, my);

  drawJuntaMark(doc, 176, 260, 1.15, 'white');
}

export function buildResponsePdfDoc(
  response: ConsultationResponse,
  config: FormConfig,
  baseUrl?: string,
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const trace = response.traceCode || 'BORRADOR-LOCAL';
  const recoveryUrl =
    buildRecoveryUrl(response.traceCode, response.editToken, baseUrl) ||
    'Disponible tras guardar o confirmar el registro';

  // Portada oficial (página 1)
  drawCoverPage(doc, response, config);

  // Página 2: Resumen y contenido estructurado
  doc.addPage();
  let y = MARGIN_TOP;

  // 1. Resumen y trazabilidad de la consulta
  y = addNumberedHeading(doc, y, '1. Resumen y trazabilidad de la consulta');

  const consejeria = response.respondent.consejeriaName || '—';
  const fondos = response.respondent.selectedFunds.join(' y ') || '—';
  const fecha = formatDateEs(response.submittedAt || response.updatedAt);
  const statusText = getStatusLabel(response.status);
  const hashPreview = response.contentHash ? `${response.contentHash.slice(0, 44)}...` : 'Pendiente';

  const summaryIntro = sanitizePdfText(
    `El presente documento recoge la respuesta remitida por la ${consejeria} en el marco de los trabajos preparatorios de la programación de los fondos europeos 2028-2034 de la Dirección General de Fondos Europeos (DGFE).`,
  );
  const summaryLines = doc.splitTextToSize(summaryIntro, CONTENT_W - 10);
  const recoveryLines = doc.splitTextToSize(sanitizePdfText(recoveryUrl), CONTENT_W - 47);
  const boxH = summaryLines.length * 4.3 + 31 + recoveryLines.length * 3.8;

  doc.setFillColor(...JA_GRAY_BOX);
  doc.rect(MARGIN_L, y, CONTENT_W, boxH, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.1);
  doc.setTextColor(...JA_INK);
  doc.text(summaryLines, MARGIN_L + 5, y + 6.5, { lineHeightFactor: 1.28 });

  const kvY = y + 6.5 + summaryLines.length * 4.3 + 3.5;
  doc.setDrawColor(...JA_BORDER);
  doc.setLineWidth(0.25);
  doc.line(MARGIN_L + 5, kvY - 2.5, MARGIN_L + CONTENT_W - 5, kvY - 2.5);

  doc.setFontSize(8.2);
  doc.setFont('helvetica', 'bold');
  doc.text('Código de trazabilidad:', MARGIN_L + 5, kvY + 2);
  doc.setFont('helvetica', 'normal');
  doc.text(sanitizePdfText(trace), MARGIN_L + 42, kvY + 2);

  doc.setFont('helvetica', 'bold');
  doc.text('Ámbito / Fondos:', MARGIN_L + 104, kvY + 2);
  doc.setFont('helvetica', 'normal');
  doc.text(sanitizePdfText(fondos), MARGIN_L + 132, kvY + 2);

  doc.setFont('helvetica', 'bold');
  doc.text('Estado del registro:', MARGIN_L + 5, kvY + 7);
  doc.setFont('helvetica', 'normal');
  doc.text(sanitizePdfText(statusText), MARGIN_L + 42, kvY + 7);

  doc.setFont('helvetica', 'bold');
  doc.text('Fecha registro:', MARGIN_L + 5, kvY + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(sanitizePdfText(fecha), MARGIN_L + 42, kvY + 12);

  doc.setFont('helvetica', 'bold');
  doc.text('Versión cuestionario:', MARGIN_L + 104, kvY + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(sanitizePdfText(`v${response.configVersion}`), MARGIN_L + 136, kvY + 12);

  doc.setFont('helvetica', 'bold');
  doc.text('Huella SHA-256:', MARGIN_L + 5, kvY + 17);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...JA_MUTED);
  doc.text(sanitizePdfText(hashPreview), MARGIN_L + 42, kvY + 17);

  doc.setTextColor(...JA_INK);
  doc.setFont('helvetica', 'bold');
  doc.text('Enlace para retomar:', MARGIN_L + 5, kvY + 22);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...JA_GREEN);
  doc.text(recoveryLines, MARGIN_L + 42, kvY + 22, { lineHeightFactor: 1.25 });
  doc.setTextColor(...JA_INK);

  y += boxH + 10;

  // 2. Contenidos y respuestas de la consulta
  y = addNumberedHeading(doc, y, '2. Contenidos y respuestas de la consulta');

  // Bloque 1
  y = addSageBlockBand(doc, y, 'Bloque 1. Identificación de la Consejería y persona de contacto');
  const block1Fields = getActiveFieldsForBlock(config, 'block1');
  const idRows: string[][] = [
    ['Consejería', sanitizePdfText(consejeria)],
    ['Programas aplicables', sanitizePdfText(fondos)],
    ['Persona de contacto (cumplimenta)', sanitizePdfText(response.respondent.contactName || '—')],
    ['Cargo o puesto', sanitizePdfText(response.respondent.contactRole || '—')],
    [
      'Correo electrónico / Teléfono',
      sanitizePdfText(
        `${response.respondent.contactEmail || '—'}${response.respondent.contactPhone ? ` · ${response.respondent.contactPhone}` : ''}`,
      ),
    ],
    ...block1Fields.map((f) => [
      sanitizePdfText(f.label),
      sanitizePdfText(formatFieldAnswer(f, response.block1Answers[f.id])),
    ]),
  ];

  autoTable(doc, {
    startY: y,
    margin: { top: MARGIN_TOP, left: MARGIN_L, right: MARGIN_R, bottom: MARGIN_BOTTOM },
    head: [['Campo', 'Información declarada']],
    body: idRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: JA_INK,
      lineColor: JA_BORDER,
      lineWidth: 0.2,
      cellPadding: 2.5,
      valign: 'top',
    },
    headStyles: {
      fillColor: JA_GREEN,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.6,
    },
    columnStyles: {
      0: { cellWidth: 64, fontStyle: 'bold', fillColor: [249, 250, 249] },
    },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 9;

  // Bloque 2: Retos 2028-2034 vinculados a instrumentos andaluces (OE ref. 2021-2027)
  y = addSageBlockBand(doc, y, 'Bloque 2. Alineación estratégica y retos 2028-2034');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.0);
  doc.setTextColor(...JA_MUTED);
  doc.text(
    sanitizePdfText(
      'Nota: los Objetivos Específicos mostrados corresponden al marco 2021-2027 únicamente como referencia. Los retos declarados corresponden al periodo 2028-2034.',
    ),
    MARGIN_L,
    y,
    { maxWidth: CONTENT_W },
  );
  y += 8.5;

  const challengeRows: string[][] = [];
  for (const al of response.alignments) {
    const challenges = getAlignmentChallenges(al);
    if (challenges.length === 0) {
      challengeRows.push([
        sanitizePdfText(al.fund),
        sanitizePdfText(`${al.parentLabel}\n${al.oeLabel}`),
        'Sin retos declarados',
        '—',
      ]);
      continue;
    }
    challenges.forEach((ch, idx) => {
      const instText = ch.instruments
        .filter((i) => i.name.trim())
        .map((i) => `- ${i.name.trim()} [${getInstrumentStatusLabel(i.status)}]`)
        .join('\n');
      challengeRows.push([
        sanitizePdfText(al.fund),
        sanitizePdfText(`${al.parentLabel}\n${al.oeLabel}`),
        sanitizePdfText(`Reto ${idx + 1}: ${ch.description || '—'}`),
        sanitizePdfText(instText || '—'),
      ]);
    });
  }

  if (challengeRows.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...JA_MUTED);
    doc.text('No se han registrado retos estratégicos en el Bloque 2.', MARGIN_L + 2, y + 3);
    y += 10;
  } else {
    autoTable(doc, {
      startY: y,
      margin: { top: MARGIN_TOP, left: MARGIN_L, right: MARGIN_R, bottom: MARGIN_BOTTOM },
      rowPageBreak: 'avoid',
      head: [
        [
          'Fondo',
          'OP / Prioridad y OE (Ref. 2021-2027)',
          'Reto 2028-2034',
          'Instrumentos andaluces y estado',
        ],
      ],
      body: challengeRows,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.8,
        textColor: JA_INK,
        lineColor: JA_BORDER,
        lineWidth: 0.2,
        cellPadding: 2.3,
        valign: 'top',
      },
      headStyles: {
        fillColor: JA_GREEN,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.0,
      },
      columnStyles: {
        0: { cellWidth: 15, fontStyle: 'bold', halign: 'center' },
        1: { cellWidth: 42 },
        2: { cellWidth: 55 },
        3: { cellWidth: 58 },
      },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 6;
  }

  const block2Fields = getActiveFieldsForBlock(config, 'block2');
  if (block2Fields.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { top: MARGIN_TOP, left: MARGIN_L, right: MARGIN_R, bottom: MARGIN_BOTTOM },
      head: [['Cuestión adicional (Bloque 2)', 'Respuesta']],
      body: block2Fields.map((f) => [
        sanitizePdfText(f.label),
        sanitizePdfText(formatFieldAnswer(f, response.block2Answers[f.id])),
      ]),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.2,
        textColor: JA_INK,
        lineColor: JA_BORDER,
        lineWidth: 0.2,
        cellPadding: 2.3,
      },
      headStyles: { fillColor: JA_GREEN, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.3 },
      columnStyles: { 0: { cellWidth: 68, fontStyle: 'bold', fillColor: [249, 250, 249] } },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 8;
  } else {
    y += 3;
  }

  // Bloque 3 (evitar banda + cabecera huérfana al final de página)
  y = ensureSpace(doc, y, 52);
  y = addSageBlockBand(doc, y, 'Bloque 3. Revisión y propuesta de actuaciones 2028-2034');

  const decisionOrder: ActionDecision[] = ['eliminar', 'mantener', 'modificar', 'nueva'];
  const countBy = (fund: 'FEDER' | 'FSE+', dec: ActionDecision) =>
    response.actions.filter((a) => a.fund === fund && a.decision === dec).length;

  const summaryBody = decisionOrder.map((dec) => {
    const fCount = countBy('FEDER', dec);
    const sCount = countBy('FSE+', dec);
    return [
      sanitizePdfText(getDecisionLabel(config, dec)),
      String(fCount),
      String(sCount),
      String(fCount + sCount),
    ];
  });
  const totalFeder = response.actions.filter((a) => a.fund === 'FEDER').length;
  const totalFse = response.actions.filter((a) => a.fund === 'FSE+').length;
  summaryBody.push(['Total general', String(totalFeder), String(totalFse), String(totalFeder + totalFse)]);

  autoTable(doc, {
    startY: y,
    margin: { top: MARGIN_TOP, left: MARGIN_L, right: MARGIN_R, bottom: MARGIN_BOTTOM },
    rowPageBreak: 'avoid',
    head: [['Decisión sobre actuaciones', 'FEDER', 'FSE+', 'Total']],
    body: summaryBody,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.4,
      textColor: JA_INK,
      lineColor: JA_BORDER,
      lineWidth: 0.2,
      cellPadding: 2.2,
    },
    headStyles: {
      fillColor: JA_SAGE,
      textColor: JA_INK,
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    columnStyles: {
      0: { cellWidth: 104 },
      1: { cellWidth: 22, halign: 'center' },
      2: { cellWidth: 22, halign: 'center' },
      3: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.row.index === summaryBody.length - 1) {
        data.cell.styles.fillColor = JA_SAGE;
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 7;

  const renderFundActions = (fund: 'FEDER' | 'FSE+', caption: string) => {
    const items = response.actions.filter((a) => a.fund === fund);
    if (items.length === 0) return;

    y = ensureSpace(doc, y, 24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(...JA_INK);
    doc.text(sanitizePdfText(caption), MARGIN_L, y);
    y += 3.5;

    const bodyRows = items.map((act, idx) => {
      const visibleFields = getVisibleActionFields(config, act.decision);
      const details = visibleFields
        .map((f) => {
          const val = formatFieldAnswer(f, act.fieldValues[f.id]);
          if (val === '—') return null;
          return `${f.label}: ${val}`;
        })
        .filter(Boolean)
        .join('\n');

      return [
        String(idx + 1),
        sanitizePdfText(`${act.parentLabel}\n${act.oeLabel}`),
        sanitizePdfText(act.decision === 'nueva' ? 'Nueva actuación' : act.taLabel || 'Nueva actuación'),
        sanitizePdfText(getDecisionLabel(config, act.decision)),
        sanitizePdfText(details || 'Sin observaciones adicionales'),
      ];
    });

    autoTable(doc, {
      startY: y,
      margin: { top: MARGIN_TOP, left: MARGIN_L, right: MARGIN_R, bottom: MARGIN_BOTTOM },
      rowPageBreak: 'avoid',
      head: [
        [
          '#',
          fund === 'FEDER' ? 'Objetivo político / OE' : 'Prioridad / OE',
          'Tipo de actuación',
          'Decisión',
          'Detalle, importe estimado y justificación',
        ],
      ],
      body: bodyRows,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        textColor: JA_INK,
        lineColor: JA_BORDER,
        lineWidth: 0.2,
        cellPadding: 2.2,
        valign: 'top',
      },
      headStyles: {
        fillColor: JA_GREEN,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.9,
      },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 32 },
        2: { cellWidth: 35 },
        3: { cellWidth: 27, fontStyle: 'bold' },
        4: { cellWidth: 68 },
      },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 7;
  };

  if (response.actions.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...JA_MUTED);
    doc.text('No se han registrado actuaciones en el Bloque 3.', MARGIN_L + 2, y + 3);
    y += 10;
  } else {
    renderFundActions('FEDER', 'Tabla 3A. Actuaciones revisadas y propuestas — Ámbito FEDER');
    renderFundActions('FSE+', 'Tabla 3B. Actuaciones revisadas y propuestas — Ámbito FSE+');
  }

  // Bloque 4
  y = addSageBlockBand(doc, y, 'Bloque 4. Consideraciones finales y firma electrónica');

  const block4Fields = getActiveFieldsForBlock(config, 'block4');
  if (block4Fields.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { top: MARGIN_TOP, left: MARGIN_L, right: MARGIN_R, bottom: MARGIN_BOTTOM },
      head: [['Cuestión de cierre', 'Respuesta']],
      body: block4Fields.map((f) => [
        sanitizePdfText(f.label),
        sanitizePdfText(formatFieldAnswer(f, response.block4Answers[f.id])),
      ]),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.3,
        textColor: JA_INK,
        lineColor: JA_BORDER,
        lineWidth: 0.2,
        cellPadding: 2.5,
      },
      headStyles: { fillColor: JA_GREEN, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.4 },
      columnStyles: { 0: { cellWidth: 68, fontStyle: 'bold', fillColor: [249, 250, 249] } },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 6;
  }

  // Aviso provisional crema
  const noticeText = sanitizePdfText(
    response.isDemo
      ? 'Documento generado con datos de ejemplo para demostración interna. Carácter provisional: las propuestas reglamentarias para el periodo 2028-2034 siguen sujetas a negociación y aprobación europea.'
      : config.block1.provisionalNotice,
  );
  const noticeLines = doc.splitTextToSize(noticeText, CONTENT_W - 8);
  const noticeH = noticeLines.length * 4.0 + 6.5;
  y = ensureSpace(doc, y, noticeH + 4);
  doc.setFillColor(...JA_CREAM);
  doc.rect(MARGIN_L, y, CONTENT_W, noticeH, 'F');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.0);
  doc.setTextColor(92, 69, 0);
  doc.text(noticeLines, MARGIN_L + 4, y + 5.2, { lineHeightFactor: 1.25 });
  y += noticeH + 7;

  // Diligencia de conformidad PROVISIONAL: firma la persona titular de la Viceconsejería
  const sigBoxH = 50;
  y = ensureSpace(doc, y, sigBoxH + 6);
  doc.setDrawColor(...JA_GREEN);
  doc.setLineWidth(0.45);
  doc.setFillColor(255, 255, 255);
  doc.rect(MARGIN_L, y, CONTENT_W, sigBoxH, 'FD');

  doc.setFillColor(...JA_SAGE);
  doc.rect(MARGIN_L, y, CONTENT_W, 7.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(...JA_INK);
  doc.text(
    'DILIGENCIA DE CONFORMIDAD Y FIRMA ELECTRÓNICA — VICECONSEJERÍA [TEXTO PROVISIONAL]',
    MARGIN_L + 4,
    y + 5.1,
  );

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.6);
  doc.setTextColor(122, 82, 0);
  doc.text(
    '[Redacción provisional pendiente de validación definitiva por la DGFE]',
    MARGIN_L + 4,
    y + 12.2,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...JA_INK);
  const contacto = response.respondent.contactName
    ? `${response.respondent.contactName}${response.respondent.contactRole ? ` (${response.respondent.contactRole})` : ''}`
    : 'persona de contacto designada';
  const diligencia = sanitizePdfText(
    `La persona titular de la Viceconsejería correspondiente a la ${consejeria} valida y presta su conformidad a la información recogida en esta consulta preparatoria 2028-2034, cumplimentada por ${contacto}.`,
  );
  const dLines = doc.splitTextToSize(diligencia, CONTENT_W - 8);
  doc.text(dLines, MARGIN_L + 4, y + 17.8, { lineHeightFactor: 1.3 });

  doc.setDrawColor(...JA_BORDER);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_L + 4, y + 39.5, MARGIN_L + 112, y + 39.5);
  doc.setFontSize(7.5);
  doc.setTextColor(...JA_MUTED);
  doc.text(
    'Firma electrónica de la persona titular de la Viceconsejería (Autofirma / Port@firmas) y sello CSV',
    MARGIN_L + 4,
    y + 44.2,
  );
  doc.text(sanitizePdfText(`Ref.: ${trace}`), MARGIN_L + CONTENT_W - 4, y + 44.2, { align: 'right' });

  // Logo superior derecho y pie en páginas interiores
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    drawJuntaMark(doc, 178, 8, 0.9, 'green');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...JA_MUTED);
    doc.text(sanitizePdfText(`Consulta preparatoria Fondos Europeos 2028-2034  ·  Ref. ${trace}`), MARGIN_L, 286);
    doc.setFontSize(9);
    doc.setTextColor(...JA_INK);
    doc.text(String(p), PAGE_W - MARGIN_R, 286, { align: 'right' });
  }

  return doc;
}

export function exportResponseToPdf(
  response: ConsultationResponse,
  config: FormConfig,
  baseUrl?: string,
): void {
  const doc = buildResponsePdfDoc(response, config, baseUrl);
  const trace = response.traceCode || 'BORRADOR-LOCAL';
  const cleanFile = `Consulta_DGFE_2028_${trace.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  doc.save(cleanFile);
}
