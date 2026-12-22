import * as XLSX from 'xlsx';
import type { ConsultationResponse, FormConfig } from '../types/schema';
import {
  buildRecoveryUrl,
  formatDateEs,
  formatFieldAnswer,
  getActiveFieldsForBlock,
  getAlignmentChallenges,
  getDecisionLabel,
  getEstimatedAmountField,
  getInstrumentStatusLabel,
  parseNumericAmount,
} from './helpers';

export function buildConsolidatedWorkbook(
  responses: ConsultationResponse[],
  config: FormConfig,
  baseUrl?: string,
): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const block1Fields = getActiveFieldsForBlock(config, 'block1');
  const block2Fields = getActiveFieldsForBlock(config, 'block2');
  const block3Fields = getActiveFieldsForBlock(config, 'block3_action');
  const block4Fields = getActiveFieldsForBlock(config, 'block4');
  const amountField = getEstimatedAmountField(config);
  const nonAmountBlock3Fields = block3Fields.filter((f) => f.id !== amountField?.id);

  // Hoja 1: Resumen por Consejería (sin columna Centro_Directivo)
  const resumenRows = responses.map((r) => {
    const retosCount = r.alignments.reduce((sum, al) => sum + getAlignmentChallenges(al).length, 0);
    const totalImporte = amountField
      ? r.actions.reduce((sum, a) => {
          const n = parseNumericAmount(a.fieldValues[amountField.id]);
          return n !== null ? sum + n : sum;
        }, 0)
      : 0;

    const row: Record<string, string | number> = {
      Codigo_Trazabilidad: r.traceCode || 'BORRADOR',
      Estado: r.status.toUpperCase(),
      Es_Demo_Piloto: r.isDemo ? 'Sí' : 'No',
      Version_Cuestionario: r.configVersion,
      Consejeria: r.respondent.consejeriaName,
      Fondos_Aplicables: r.respondent.selectedFunds.join(' + '),
      Persona_Contacto: r.respondent.contactName,
      Cargo_Contacto: r.respondent.contactRole,
      Email_Contacto: r.respondent.contactEmail,
      Telefono_Contacto: r.respondent.contactPhone || '',
      Num_OE_Ref_21_27: r.alignments.length,
      Num_Retos_2028_2034: retosCount,
      Num_Actuaciones_FEDER: r.actions.filter((a) => a.fund === 'FEDER').length,
      Num_Actuaciones_FSE_Plus: r.actions.filter((a) => a.fund === 'FSE+').length,
      Num_Nuevas_Propuestas: r.actions.filter((a) => a.decision === 'nueva').length,
      Importe_Total_Estimado_EUR: totalImporte,
      Fecha_Actualizacion: formatDateEs(r.updatedAt),
      Fecha_Registro: formatDateEs(r.submittedAt || r.updatedAt),
      Enlace_Retomar: buildRecoveryUrl(r.traceCode, r.editToken, baseUrl),
      PDF_Firmado: r.signedPdf ? r.signedPdf.filename : 'Pendiente',
      Huella_SHA256: r.contentHash,
    };
    for (const f of block1Fields) {
      row[`B1_${f.label}`] = formatFieldAnswer(f, r.block1Answers[f.id]);
    }
    for (const f of block4Fields) {
      row[`B4_${f.label}`] = formatFieldAnswer(f, r.block4Answers[f.id]);
    }
    return row;
  });
  const wsResumen = XLSX.utils.json_to_sheet(
    resumenRows.length ? resumenRows : [{ Mensaje: 'Sin respuestas registradas todavía' }],
  );
  XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen_Consejerias');

  // Hoja 2: Alineación Estratégica — Retos 2028-2034 e Instrumentos Andaluces
  const retoRows: Record<string, string | number>[] = [];
  for (const r of responses) {
    for (const al of r.alignments) {
      const challenges = getAlignmentChallenges(al);
      if (challenges.length === 0) {
        const row: Record<string, string | number> = {
          Codigo_Trazabilidad: r.traceCode || 'BORRADOR',
          Consejeria: r.respondent.consejeriaName,
          Fondo: al.fund,
          OP_o_Prioridad_Ref_21_27: al.parentLabel,
          Objetivo_Especifico_Ref_21_27: al.oeLabel,
          Num_Reto: 0,
          Reto_2028_2034: '',
          Instrumento_Andaluz: '',
          Estado_Instrumento: '',
        };
        for (const f of block2Fields) {
          row[`B2_${f.label}`] = formatFieldAnswer(f, r.block2Answers[f.id]);
        }
        retoRows.push(row);
        continue;
      }

      challenges.forEach((ch, chIdx) => {
        const validInstruments = ch.instruments.filter((i) => i.name.trim().length > 0);
        if (validInstruments.length === 0) {
          const row: Record<string, string | number> = {
            Codigo_Trazabilidad: r.traceCode || 'BORRADOR',
            Consejeria: r.respondent.consejeriaName,
            Fondo: al.fund,
            OP_o_Prioridad_Ref_21_27: al.parentLabel,
            Objetivo_Especifico_Ref_21_27: al.oeLabel,
            Num_Reto: chIdx + 1,
            Reto_2028_2034: ch.description,
            Instrumento_Andaluz: '',
            Estado_Instrumento: '',
          };
          for (const f of block2Fields) {
            row[`B2_${f.label}`] = formatFieldAnswer(f, r.block2Answers[f.id]);
          }
          retoRows.push(row);
          return;
        }

        for (const inst of validInstruments) {
          const row: Record<string, string | number> = {
            Codigo_Trazabilidad: r.traceCode || 'BORRADOR',
            Consejeria: r.respondent.consejeriaName,
            Fondo: al.fund,
            OP_o_Prioridad_Ref_21_27: al.parentLabel,
            Objetivo_Especifico_Ref_21_27: al.oeLabel,
            Num_Reto: chIdx + 1,
            Reto_2028_2034: ch.description,
            Instrumento_Andaluz: inst.name.trim(),
            Estado_Instrumento: getInstrumentStatusLabel(inst.status),
          };
          for (const f of block2Fields) {
            row[`B2_${f.label}`] = formatFieldAnswer(f, r.block2Answers[f.id]);
          }
          retoRows.push(row);
        }
      });
    }
  }
  const wsRetos = XLSX.utils.json_to_sheet(
    retoRows.length ? retoRows : [{ Mensaje: 'Sin retos ni instrumentos andaluces registrados' }],
  );
  XLSX.utils.book_append_sheet(wb, wsRetos, 'Retos_Instrumentos_28_34');

  // Hojas 3 y 4: Actuaciones separadas por FEDER y FSE+
  const buildActionsSheet = (fund: 'FEDER' | 'FSE+') => {
    const rows: Record<string, string | number>[] = [];
    for (const r of responses) {
      for (const act of r.actions.filter((a) => a.fund === fund)) {
        const numericAmount = amountField ? parseNumericAmount(act.fieldValues[amountField.id]) : null;
        const row: Record<string, string | number> = {
          Codigo_Trazabilidad: r.traceCode || 'BORRADOR',
          Estado_Consulta: r.status.toUpperCase(),
          Consejeria: r.respondent.consejeriaName,
          Fondo: act.fund,
          [fund === 'FEDER' ? 'Objetivo_Politico' : 'Prioridad']: act.parentLabel,
          Objetivo_Especifico: act.oeLabel,
          Tipo_Actuacion: act.decision === 'nueva' ? 'Nueva actuación' : act.taLabel || 'Nueva actuación',
          Decision_2028_2034: getDecisionLabel(config, act.decision),
          Importe_Estimado_EUR: numericAmount !== null ? numericAmount : '',
        };
        for (const f of nonAmountBlock3Fields) {
          row[f.label] = formatFieldAnswer(f, act.fieldValues[f.id]);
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
    Version_Formulario: r.configVersion,
    Fecha_Registro: formatDateEs(r.submittedAt || r.updatedAt),
    Enlace_Retomar: buildRecoveryUrl(r.traceCode, r.editToken, baseUrl),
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

export function exportSingleResponseExcel(
  response: ConsultationResponse,
  config: FormConfig,
  baseUrl?: string,
): void {
  const wb = buildConsolidatedWorkbook([response], config, baseUrl);
  const trace = (response.traceCode || 'BORRADOR').replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(wb, `Consulta_DGFE_2028_${trace}.xlsx`);
}

export function exportConsolidatedDatasetExcel(
  responses: ConsultationResponse[],
  config: FormConfig,
  baseUrl?: string,
): void {
  const wb = buildConsolidatedWorkbook(responses, config, baseUrl);
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Dataset_DGFE_Fondos_2028_2034_${stamp}.xlsx`);
}
