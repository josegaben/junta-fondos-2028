import * as XLSX from 'xlsx';
import type { ConsultationResponse, FormConfig } from '../types/schema';
import {
  formatAnswerValue,
  formatDateEs,
  getActiveFieldsForBlock,
  getDecisionLabel,
} from './helpers';

function buildConsolidatedSheets(responses: ConsultationResponse[], config: FormConfig): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const block1Fields = getActiveFieldsForBlock(config, 'block1');
  const block2Fields = getActiveFieldsForBlock(config, 'block2');
  const block3Fields = getActiveFieldsForBlock(config, 'block3_action');
  const block4Fields = getActiveFieldsForBlock(config, 'block4');

  // Hoja 1: Resumen por Consejería y Centro Directivo
  const resumenRows = responses.map((r) => {
    const row: Record<string, string | number> = {
      Codigo_Trazabilidad: r.traceCode || 'BORRADOR',
      Estado: r.status.toUpperCase(),
      Es_Demo_Piloto: r.isDemo ? 'Sí' : 'No',
      Version_Cuestionario: r.configVersion,
      Consejeria: r.respondent.consejeriaName,
      Centro_Directivo: r.respondent.customCentroDirectivo || r.respondent.centroDirectivoName,
      Fondos_Aplicables: r.respondent.selectedFunds.join(' + '),
      Responsable: r.respondent.contactName,
      Cargo: r.respondent.contactRole,
      Email: r.respondent.contactEmail,
      Telefono: r.respondent.contactPhone || '',
      Num_Alineaciones_OE: r.alignments.length,
      Num_Actuaciones_FEDER: r.actions.filter((a) => a.fund === 'FEDER').length,
      Num_Actuaciones_FSE_Plus: r.actions.filter((a) => a.fund === 'FSE+').length,
      Num_Nuevas_Propuestas: r.actions.filter((a) => a.decision === 'nueva').length,
      Fecha_Actualizacion: formatDateEs(r.updatedAt),
      Fecha_Envio: formatDateEs(r.submittedAt),
      PDF_Firmado: r.signedPdf ? r.signedPdf.filename : 'Pendiente',
      Huella_SHA256: r.contentHash,
    };
    for (const f of block1Fields) {
      row[`B1_${f.label}`] = formatAnswerValue(r.block1Answers[f.id]);
    }
    for (const f of block4Fields) {
      row[`B4_${f.label}`] = formatAnswerValue(r.block4Answers[f.id]);
    }
    return row;
  });
  const wsResumen = XLSX.utils.json_to_sheet(
    resumenRows.length ? resumenRows : [{ Mensaje: 'Sin respuestas registradas todavía' }],
  );
  XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen_Consejerias');

  // Hoja 2: Alineación Estratégica (Bloque 2)
  const alignRows: Record<string, string>[] = [];
  for (const r of responses) {
    for (const al of r.alignments) {
      const row: Record<string, string> = {
        Codigo_Trazabilidad: r.traceCode || 'BORRADOR',
        Consejeria: r.respondent.consejeriaName,
        Centro_Directivo: r.respondent.customCentroDirectivo || r.respondent.centroDirectivoName,
        Fondo: al.fund,
        OP_o_Prioridad: al.parentLabel,
        Objetivo_Especifico: al.oeLabel,
        Estrategias_Comision_Europea: al.euStrategies.join(' | '),
        Instrumentos_Nacionales: al.nationalInstruments.join(' | '),
        Instrumentos_Regionales: al.regionalInstruments.join(' | '),
        Otros_Instrumentos: al.otherInstruments || '',
        Observaciones: al.notes || '',
      };
      for (const f of block2Fields) {
        row[`B2_${f.label}`] = formatAnswerValue(r.block2Answers[f.id]);
      }
      alignRows.push(row);
    }
  }
  const wsAlign = XLSX.utils.json_to_sheet(
    alignRows.length ? alignRows : [{ Mensaje: 'Sin alineaciones estratégicas registradas' }],
  );
  XLSX.utils.book_append_sheet(wb, wsAlign, 'Alineacion_Estrategica');

  // Hojas 3 y 4: Actuaciones separadas por FEDER y FSE+
  const buildActionsSheet = (fund: 'FEDER' | 'FSE+') => {
    const rows: Record<string, string>[] = [];
    for (const r of responses) {
      for (const act of r.actions.filter((a) => a.fund === fund)) {
        const row: Record<string, string> = {
          Codigo_Trazabilidad: r.traceCode || 'BORRADOR',
          Estado_Consulta: r.status.toUpperCase(),
          Consejeria: r.respondent.consejeriaName,
          Centro_Directivo: r.respondent.customCentroDirectivo || r.respondent.centroDirectivoName,
          Fondo: act.fund,
          [fund === 'FEDER' ? 'Objetivo_Politico' : 'Prioridad']: act.parentLabel,
          Objetivo_Especifico: act.oeLabel,
          Tipo_Actuacion: act.taLabel || 'Nueva actuación propuesta',
          Decision_2028_2034: getDecisionLabel(config, act.decision),
        };
        for (const f of block3Fields) {
          row[f.label] = formatAnswerValue(act.fieldValues[f.id]);
        }
        rows.push(row);
      }
    }
    return XLSX.utils.json_to_sheet(
      rows.length ? rows : [{ Mensaje: `Sin actuaciones ${fund} registradas` }],
    );
  };

  XLSX.utils.book_append_sheet(wb, buildActionsSheet('FEDER'), 'Actuaciones_FEDER');
  XLSX.utils.book_append_sheet(wb, buildActionsSheet('FSE+'), 'Actuaciones_FSE_Plus');

  // Hoja 5: Trazabilidad y Firmas
  const traceRows = responses.map((r) => ({
    Codigo_Trazabilidad: r.traceCode || 'BORRADOR',
    Estado: r.status,
    Consejeria: r.respondent.consejeriaName,
    Centro_Directivo: r.respondent.customCentroDirectivo || r.respondent.centroDirectivoName,
    Version_Formulario: r.configVersion,
    Huella_SHA256: r.contentHash,
    PDF_Firmado_Adjunto: r.signedPdf ? 'Sí' : 'No',
    Archivo_PDF: r.signedPdf?.filename || '',
    Fecha_Firma: formatDateEs(r.signedPdf?.uploadedAt),
  }));
  const wsTrace = XLSX.utils.json_to_sheet(
    traceRows.length ? traceRows : [{ Mensaje: 'Sin registros' }],
  );
  XLSX.utils.book_append_sheet(wb, wsTrace, 'Trazabilidad_Firmas');

  return wb;
}

export function exportSingleResponseExcel(response: ConsultationResponse, config: FormConfig): void {
  const wb = buildConsolidatedSheets([response], config);
  const trace = (response.traceCode || 'BORRADOR').replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(wb, `Consulta_DGFE_2028_${trace}.xlsx`);
}

export function exportConsolidatedDatasetExcel(
  responses: ConsultationResponse[],
  config: FormConfig,
): void {
  const wb = buildConsolidatedSheets(responses, config);
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Dataset_DGFE_Fondos_2028_2034_${stamp}.xlsx`);
}
