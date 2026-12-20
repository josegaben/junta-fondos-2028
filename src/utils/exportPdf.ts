import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ConsultationResponse, FormConfig } from '../types/schema';
import {
  formatAnswerValue,
  formatDateEs,
  getActiveFieldsForBlock,
  getDecisionLabel,
  getVisibleActionFields,
} from './helpers';

type JsPdfWithAutoTable = jsPDF & {
  lastAutoTable?: { finalY: number };
};

function sanitizePdfText(raw: string | undefined | null): string {
  if (!raw) return '';
  return String(raw)
    .replaceAll('€', ' EUR')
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

function addSectionBand(doc: JsPdfWithAutoTable, y: number, title: string): number {
  if (y > 258) {
    doc.addPage();
    y = 20;
  }
  doc.setFillColor(230, 242, 232);
  doc.rect(14, y, 182, 8, 'F');
  doc.setFillColor(0, 104, 55);
  doc.rect(14, y, 2.2, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(0, 82, 43);
  doc.text(sanitizePdfText(title), 19, y + 5.6);
  doc.setTextColor(21, 32, 25);
  return y + 12;
}

export function exportResponseToPdf(response: ConsultationResponse, config: FormConfig): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();

  // Cabecera institucional Junta de Andalucía
  doc.setFillColor(0, 104, 55);
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Monograma geométrico "A" estilizado
  doc.setFillColor(255, 255, 255);
  doc.triangle(16, 21, 21.5, 7, 27, 21, 'F');
  doc.setFillColor(0, 104, 55);
  doc.triangle(19.2, 21, 21.5, 13.5, 23.8, 21, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(sanitizePdfText('JUNTA DE ANDALUCÍA · Dirección General de Fondos Europeos'), 32, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(sanitizePdfText(config.title), 32, 18);
  doc.setFontSize(8);
  doc.text(sanitizePdfText('Documento oficial de consulta preparatoria · Periodo 2028-2034'), 32, 23);

  // Caja de Trazabilidad
  let y = 34;
  doc.setFillColor(247, 249, 247);
  doc.setDrawColor(195, 223, 200);
  doc.roundedRect(14, y, 182, 22, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(0, 82, 43);
  doc.text('TRAZABILIDAD Y CONTROL DE INTEGRIDAD', 18, y + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(21, 32, 25);
  const trace = response.traceCode || 'BORRADOR-LOCAL';
  const statusLabel =
    response.status === 'firmada'
      ? 'FIRMADA ELECTRÓNICAMENTE'
      : response.status === 'enviada'
        ? 'CONFIRMADA (PENDIENTE DE FIRMA)'
        : 'BORRADOR';
  doc.text(sanitizePdfText(`Código de trazabilidad: ${trace}`), 18, y + 11);
  doc.text(sanitizePdfText(`Estado: ${statusLabel}   |   Versión consulta: v${response.configVersion}`), 18, y + 15.5);
  doc.text(
    sanitizePdfText(`Fecha registro: ${formatDateEs(response.submittedAt || response.updatedAt)}`),
    115,
    y + 11,
  );
  doc.text(
    sanitizePdfText(`Huella SHA-256: ${(response.contentHash || 'pendiente').slice(0, 32)}...`),
    18,
    y + 19.8,
  );

  y += 28;

  // Sección 1: Identificación y Bloque 1
  y = addSectionBand(doc, y, '1. Identificación de la Consejería y Centro Directivo');
  const block1Fields = getActiveFieldsForBlock(config, 'block1');
  const idRows: string[][] = [
    ['Consejería', sanitizePdfText(response.respondent.consejeriaName || '—')],
    [
      'Centro Directivo / Organismo',
      sanitizePdfText(response.respondent.customCentroDirectivo || response.respondent.centroDirectivoName || '—'),
    ],
    ['Ámbito de Fondos', sanitizePdfText(response.respondent.selectedFunds.join(' y ') || '—')],
    ['Persona responsable', sanitizePdfText(response.respondent.contactName || '—')],
    ['Cargo / Puesto', sanitizePdfText(response.respondent.contactRole || '—')],
    [
      'Correo / Teléfono',
      sanitizePdfText(
        `${response.respondent.contactEmail || '—'}${response.respondent.contactPhone ? ` · ${response.respondent.contactPhone}` : ''}`,
      ),
    ],
    ...block1Fields.map((f) => [
      sanitizePdfText(f.label),
      sanitizePdfText(formatAnswerValue(response.block1Answers[f.id])),
    ]),
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Campo', 'Información declarada']],
    body: idRows,
    theme: 'grid',
    headStyles: { fillColor: [0, 104, 55], textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.3, textColor: [21, 32, 25], cellPadding: 2.3 },
    columnStyles: { 0: { cellWidth: 62, fontStyle: 'bold', fillColor: [247, 249, 247] } },
  });

  y = (doc.lastAutoTable?.finalY ?? y) + 8;

  // Sección 2: Alineación Estratégica
  y = addSectionBand(doc, y, '2. Alineación estratégica de las propuestas (por Objetivo Específico)');
  if (response.alignments.length === 0) {
    doc.setFontSize(8.5);
    doc.setTextColor(78, 94, 84);
    doc.text('No se han registrado vinculaciones estratégicas en el Bloque 2.', 16, y + 3);
    y += 10;
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Fondo', 'Objetivo Específico', 'Estrategias UE', 'Inst. Nacionales', 'Inst. Regionales']],
      body: response.alignments.map((al) => [
        sanitizePdfText(al.fund),
        sanitizePdfText(`${al.parentLabel} -> ${al.oeLabel}`),
        sanitizePdfText(al.euStrategies.join('; ') || '—'),
        sanitizePdfText(al.nationalInstruments.join('; ') || '—'),
        sanitizePdfText(
          [...al.regionalInstruments, al.otherInstruments ? `Otros: ${al.otherInstruments}` : '']
            .filter(Boolean)
            .join('; ') || '—',
        ),
      ]),
      theme: 'grid',
      headStyles: { fillColor: [0, 104, 55], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7.5, textColor: [21, 32, 25], cellPadding: 2 },
      columnStyles: { 0: { cellWidth: 16, fontStyle: 'bold' }, 1: { cellWidth: 42 } },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 8;
  }

  const block2Fields = getActiveFieldsForBlock(config, 'block2');
  if (block2Fields.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Cuestión adicional (Bloque 2)', 'Respuesta']],
      body: block2Fields.map((f) => [
        sanitizePdfText(f.label),
        sanitizePdfText(formatAnswerValue(response.block2Answers[f.id])),
      ]),
      theme: 'grid',
      headStyles: { fillColor: [0, 104, 55], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8, cellPadding: 2 },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 8;
  }

  // Sección 3: Actuaciones separadas por FEDER y FSE+
  const renderFundActions = (fund: 'FEDER' | 'FSE+', title: string) => {
    const items = response.actions.filter((a) => a.fund === fund);
    if (items.length === 0) return;

    y = addSectionBand(doc, y, title);
    const bodyRows = items.map((act, idx) => {
      const visibleFields = getVisibleActionFields(config, act.decision);
      const details = visibleFields
        .map((f) => {
          const val = formatAnswerValue(act.fieldValues[f.id]);
          if (val === '—') return null;
          return `${f.label}: ${val}`;
        })
        .filter(Boolean)
        .join('\n');

      return [
        String(idx + 1),
        sanitizePdfText(`${act.parentLabel}\n${act.oeLabel}`),
        sanitizePdfText(act.taLabel || 'Nueva actuación propuesta en el OE'),
        sanitizePdfText(getDecisionLabel(config, act.decision)),
        sanitizePdfText(details || 'Sin observaciones adicionales'),
      ];
    });

    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['#', fund === 'FEDER' ? 'OP / OE' : 'Prioridad / OE', 'Tipo de Actuación (TA)', 'Decisión', 'Detalle y justificación']],
      body: bodyRows,
      theme: 'grid',
      headStyles: { fillColor: [0, 104, 55], textColor: 255, fontSize: 7.8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7.4, textColor: [21, 32, 25], cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 34 },
        2: { cellWidth: 38 },
        3: { cellWidth: 28, fontStyle: 'bold' },
      },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 8;
  };

  if (response.actions.length === 0) {
    y = addSectionBand(doc, y, '3. Revisión y propuesta de actuaciones 2028-2034');
    doc.setFontSize(8.5);
    doc.setTextColor(78, 94, 84);
    doc.text('No se han registrado actuaciones en el Bloque 3.', 16, y + 3);
    y += 10;
  } else {
    renderFundActions('FEDER', '3A. Revisión y propuesta de actuaciones · Ámbito FEDER');
    renderFundActions('FSE+', '3B. Revisión y propuesta de actuaciones · Ámbito FSE+');
  }

  // Campos adicionales Bloque 4
  const block4Fields = getActiveFieldsForBlock(config, 'block4');
  if (block4Fields.length > 0) {
    y = addSectionBand(doc, y, '4. Consideraciones adicionales de cierre');
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Cuestión', 'Respuesta']],
      body: block4Fields.map((f) => [
        sanitizePdfText(f.label),
        sanitizePdfText(formatAnswerValue(response.block4Answers[f.id])),
      ]),
      theme: 'grid',
      headStyles: { fillColor: [0, 104, 55], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8, cellPadding: 2 },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 8;
  }

  // Bloque oficial reservado para firma electrónica (Autofirma / Port@firmas)
  if (y > 225) {
    doc.addPage();
    y = 20;
  }
  y = addSectionBand(doc, y, '5. Formalización y espacio reservado para Firma Electrónica');
  doc.setDrawColor(0, 104, 55);
  doc.setFillColor(250, 252, 250);
  doc.roundedRect(14, y, 182, 42, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(0, 82, 43);
  doc.text('DILIGENCIA DE CONFORMIDAD Y FIRMA ELECTRÓNICA (AUTOFIRMA / PORT@FIRMAS)', 18, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(21, 32, 25);
  doc.text(
    sanitizePdfText(
      `D./Dña. ${response.respondent.contactName || '______________________________________'}, en calidad de ${response.respondent.contactRole || 'responsable del Centro Directivo'},`,
    ),
    18,
    y + 13,
  );
  doc.text(
    sanitizePdfText(
      `valida la información recogida para la consulta preparatoria 2028-2034 correspondiente a ${response.respondent.customCentroDirectivo || response.respondent.centroDirectivoName || 'Centro Directivo'}.`,
    ),
    18,
    y + 18,
  );

  doc.setDrawColor(180, 198, 186);
  doc.line(18, y + 34, 110, y + 34);
  doc.setFontSize(7.5);
  doc.setTextColor(78, 94, 84);
  doc.text('Espacio reservado para firma electrónica y sello CSV', 18, y + 38.5);
  doc.text(sanitizePdfText(`Ref. trazabilidad: ${trace}`), 125, y + 38.5);

  // Pie de página en todas las páginas
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setTextColor(90, 105, 95);
    doc.text(sanitizePdfText(config.block4.pdfFooterNote), 14, 289, { maxWidth: 145 });
    doc.text(`Página ${p} de ${totalPages}  |  ${trace}`, pageWidth - 14, 289, { align: 'right' });
  }

  const cleanFile = `Consulta_DGFE_2028_${trace.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  doc.save(cleanFile);
}
