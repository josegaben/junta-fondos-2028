import React, { useMemo, useState } from 'react';
import {
  ArrowsClockwise,
  Database,
  Eye,
  FilePdf,
  FileXls,
  MagnifyingGlass,
  Sparkle,
  Trash,
  X,
} from '@phosphor-icons/react';
import { buildDemoResponses } from '../../data/demoResponses';
import type { ConsultationResponse, FormConfig, ResponseStatus } from '../../types/schema';
import { deleteConsultationResponse, seedDemoResponsesApi } from '../../utils/apiClient';
import { exportConsolidatedDatasetExcel, exportSingleResponseExcel } from '../../utils/exportExcel';
import { exportResponseToPdf } from '../../utils/exportPdf';
import { DECISION_LABELS, formatAnswerValue, formatDateEs } from '../../utils/helpers';

interface ResponsesTabProps {
  config: FormConfig;
  responses: ConsultationResponse[];
  onRefresh: () => Promise<void>;
  loading: boolean;
}

export const ResponsesTab: React.FC<ResponsesTabProps> = ({
  config,
  responses,
  onRefresh,
  loading,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ResponseStatus>('ALL');
  const [consejeriaFilter, setConsejeriaFilter] = useState('ALL');
  const [selected, setSelected] = useState<ConsultationResponse | null>(null);
  const [seeding, setSeeding] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return responses.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (consejeriaFilter !== 'ALL' && r.respondent.consejeriaId !== consejeriaFilter) return false;
      if (!q) return true;
      return (
        r.traceCode.toLowerCase().includes(q) ||
        r.respondent.consejeriaName.toLowerCase().includes(q) ||
        r.respondent.centroDirectivoName.toLowerCase().includes(q) ||
        r.respondent.contactName.toLowerCase().includes(q)
      );
    });
  }, [responses, search, statusFilter, consejeriaFilter]);

  const kpis = useMemo(() => {
    const total = responses.length;
    const confirmed = responses.filter((r) => r.status === 'enviada' || r.status === 'firmada').length;
    const signed = responses.filter((r) => r.status === 'firmada').length;
    const totalActions = responses.reduce((acc, r) => acc + r.actions.length, 0);
    return { total, confirmed, signed, totalActions };
  }, [responses]);

  const coverageByConsejeria = useMemo(() => {
    return config.consejerias
      .filter((c) => c.active)
      .map((cons) => {
        const totalCentros = config.centrosDirectivos.filter(
          (cd) => cd.active && cd.consejeriaId === cons.id,
        ).length;
        const respondedCentros = new Set(
          responses
            .filter((r) => r.respondent.consejeriaId === cons.id)
            .map((r) => r.respondent.centroDirectivoId),
        ).size;
        return {
          id: cons.id,
          name: cons.name,
          totalCentros,
          respondedCentros,
        };
      });
  }, [config, responses]);

  const handleSeedDemos = async () => {
    try {
      setSeeding(true);
      await seedDemoResponsesApi(buildDemoResponses(config.version));
      await onRefresh();
    } finally {
      setSeeding(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteConsultationResponse(id);
    if (selected?.id === id) setSelected(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* KPIs + Acciones */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--sr-border)] rounded-[12px] overflow-hidden divide-x divide-y lg:divide-y-0 divide-[var(--sr-border)] bg-[var(--sr-bg-card)]">
        {[
          { label: 'Consultas registradas', val: kpis.total },
          { label: 'Confirmadas', val: kpis.confirmed },
          { label: 'Con PDF firmado', val: kpis.signed },
          { label: 'Actuaciones recopiladas', val: kpis.totalActions },
        ].map((k) => (
          <div key={k.label} className="p-5">
            <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
              {k.label}
            </div>
            <div className="font-display font-semibold text-3xl tracking-[-0.04em] text-[var(--sr-ink)] mt-2 tabular-nums">
              {k.val}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button type="button" onClick={handleSeedDemos} disabled={seeding} className="sr-btn-secondary">
          <Sparkle size={14} className="text-[var(--ja-accent)]" />
          {seeding ? 'Cargando...' : 'Cargar 3 ejemplos piloto'}
        </button>
        <button type="button" onClick={() => void onRefresh()} disabled={loading} className="sr-btn-secondary">
          <ArrowsClockwise size={14} />
          Actualizar
        </button>
        <button
          type="button"
          onClick={() => exportConsolidatedDatasetExcel(responses, config)}
          className="sr-btn-primary py-2 px-4"
        >
          <Database size={15} weight="bold" />
          Exportar Dataset (.xlsx)
        </button>
      </div>

      {/* Cobertura por Consejería */}
      <div className="sr-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-semibold text-sm text-[var(--sr-ink)]">
            Cobertura por Consejería (Anexo I)
          </h3>
          <span className="text-[11px] font-mono-code text-[var(--sr-ink-muted)]">
            Centros con respuesta / total
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {coverageByConsejeria.map((item) => {
            const pct = item.totalCentros
              ? Math.min(100, Math.round((item.respondedCentros / item.totalCentros) * 100))
              : 0;
            return (
              <div
                key={item.id}
                className="rounded-[10px] border border-[var(--sr-border)] p-3.5 bg-[var(--sr-bg-surface)] space-y-2"
              >
                <div className="flex items-start justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--sr-ink-secondary)] line-clamp-2">{item.name}</span>
                  <span className="font-mono-code font-semibold text-[var(--sr-ink)] shrink-0 tabular-nums">
                    {item.respondedCentros}/{item.totalCentros}
                  </span>
                </div>
                <div className="h-1 w-full rounded-full bg-[var(--sr-border)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--ja-accent)] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabla */}
      <div className="sr-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <MagnifyingGlass
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sr-ink-muted)]"
            />
            <input
              type="text"
              className="sr-input pl-9"
              placeholder="Buscar por código, Consejería, Centro o responsable..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="sr-input w-auto text-xs sm:text-sm"
            value={consejeriaFilter}
            onChange={(e) => setConsejeriaFilter(e.target.value)}
          >
            <option value="ALL">Todas las Consejerías</option>
            {config.consejerias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className="sr-input w-auto text-xs sm:text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ResponseStatus)}
          >
            <option value="ALL">Todos los estados</option>
            <option value="borrador">Borrador</option>
            <option value="enviada">Confirmada</option>
            <option value="firmada">Firmada</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--sr-border)] text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--sr-ink-muted)]">
                <th className="py-3 pr-3 font-medium">Código</th>
                <th className="py-3 pr-3 font-medium">Consejería / Centro Directivo</th>
                <th className="py-3 pr-3 font-medium">Fondos</th>
                <th className="py-3 pr-3 font-medium">Volumen</th>
                <th className="py-3 pr-3 font-medium">Estado</th>
                <th className="py-3 pr-3 font-medium">Actualizado</th>
                <th className="py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sr-border)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[var(--sr-ink-muted)]">
                    No hay consultas que coincidan con el filtro actual.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-[var(--sr-bg-surface)] transition">
                    <td className="py-3.5 pr-3 font-mono-code text-xs text-[var(--ja-accent)] whitespace-nowrap">
                      {r.traceCode}
                      {r.isDemo && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-[4px] sr-badge-amber">
                          DEMO
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="font-medium text-[var(--sr-ink)]">
                        {r.respondent.customCentroDirectivo || r.respondent.centroDirectivoName || '—'}
                      </div>
                      <div className="text-xs text-[var(--sr-ink-muted)]">
                        {r.respondent.consejeriaName} · {r.respondent.contactName}
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 font-mono-code text-xs text-[var(--sr-ink-secondary)]">
                      {r.respondent.selectedFunds.join('+')}
                    </td>
                    <td className="py-3.5 pr-3 text-xs text-[var(--sr-ink-secondary)] tabular-nums">
                      {r.actions.length} act. · {r.alignments.length} OE
                    </td>
                    <td className="py-3.5 pr-3">
                      <span
                        className={`inline-block text-[10px] font-mono-code font-semibold px-2 py-0.5 rounded-[5px] ${
                          r.status === 'firmada'
                            ? 'sr-badge-ok'
                            : r.status === 'enviada'
                              ? 'sr-badge-blue'
                              : 'sr-badge-amber'
                        }`}
                      >
                        {r.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3.5 pr-3 text-xs text-[var(--sr-ink-muted)] tabular-nums whitespace-nowrap">
                      {formatDateEs(r.updatedAt)}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelected(r)}
                          className="p-1.5 rounded-[6px] border border-[var(--sr-border)] hover:border-[var(--sr-border-strong)]"
                          title="Ver detalle"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => exportResponseToPdf(r, config)}
                          className="p-1.5 rounded-[6px] border border-[var(--sr-border)] hover:border-[var(--sr-border-strong)] text-[var(--ja-accent)]"
                          title="Descargar PDF"
                        >
                          <FilePdf size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => exportSingleResponseExcel(r, config)}
                          className="p-1.5 rounded-[6px] border border-[var(--sr-border)] hover:border-[var(--sr-border-strong)] text-[var(--ja-accent)]"
                          title="Descargar Excel"
                        >
                          <FileXls size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(r.id)}
                          className="p-1.5 rounded-[6px] sr-badge-red"
                          title="Eliminar registro"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal detalle */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div
            className="rounded-[16px] border border-[var(--sr-border-strong)] max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl"
            style={{ backgroundColor: 'var(--sr-bg-modal)' }}
          >
            <div className="px-6 py-4 border-b border-[var(--sr-border)] flex items-center justify-between">
              <div>
                <div className="font-mono-code text-xs text-[var(--ja-accent)]">{selected.traceCode}</div>
                <h4 className="font-display font-semibold text-base tracking-[-0.02em] text-[var(--sr-ink)] mt-0.5">
                  {selected.respondent.customCentroDirectivo || selected.respondent.centroDirectivoName}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-[var(--sr-ink-muted)] hover:text-[var(--sr-ink)] hover:bg-[var(--sr-btn-sec-bg-hover)]"
              >
                <X size={17} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
              <div className="rounded-[10px] bg-[var(--sr-bg-surface)] border border-[var(--sr-border)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <span className="text-[var(--sr-ink-muted)]">Consejería: </span>
                  <span className="text-[var(--sr-ink)]">{selected.respondent.consejeriaName}</span>
                </div>
                <div>
                  <span className="text-[var(--sr-ink-muted)]">Responsable: </span>
                  <span className="text-[var(--sr-ink)]">
                    {selected.respondent.contactName} ({selected.respondent.contactRole})
                  </span>
                </div>
                <div>
                  <span className="text-[var(--sr-ink-muted)]">Correo: </span>
                  <span className="text-[var(--sr-ink)]">{selected.respondent.contactEmail}</span>
                </div>
                <div>
                  <span className="text-[var(--sr-ink-muted)]">Fondos: </span>
                  <span className="font-mono-code text-[var(--sr-ink)]">
                    {selected.respondent.selectedFunds.join(' + ')}
                  </span>
                </div>
              </div>

              {selected.signedPdf && (
                <div className="rounded-[10px] border border-[var(--ja-accent-border)] bg-[var(--ja-accent-soft)] p-3.5 flex items-center justify-between">
                  <span className="text-xs">
                    PDF firmado adjunto: <strong>{selected.signedPdf.filename}</strong>
                  </span>
                  <a
                    href={`/api/signed-pdf?traceCode=${encodeURIComponent(selected.traceCode)}`}
                    className="sr-btn-primary"
                  >
                    Descargar PDF firmado
                  </a>
                </div>
              )}

              <div className="space-y-2">
                <h5 className="font-mono-code text-[11px] uppercase tracking-[0.06em] text-[var(--ja-accent)]">
                  Alineación estratégica ({selected.alignments.length})
                </h5>
                {selected.alignments.map((al) => (
                  <div key={al.id} className="rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-3.5 text-xs">
                    <div className="font-medium text-[var(--sr-ink)]">
                      [{al.fund}] {al.oeLabel}
                    </div>
                    <div className="text-[var(--sr-ink-muted)] mt-1">
                      UE: {al.euStrategies.join(', ') || '—'} | Nac: {al.nationalInstruments.join(', ') || '—'} |
                      Reg: {al.regionalInstruments.join(', ') || '—'}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <h5 className="font-mono-code text-[11px] uppercase tracking-[0.06em] text-[var(--ja-accent)]">
                  Actuaciones ({selected.actions.length})
                </h5>
                {selected.actions.map((act) => (
                  <div key={act.id} className="rounded-[10px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-3.5 text-xs space-y-1">
                    <div className="font-medium text-[var(--sr-ink)]">
                      [{act.fund}] {DECISION_LABELS[act.decision]} · {act.taLabel || 'Nueva actuación'}
                    </div>
                    {Object.entries(act.fieldValues).map(([k, v]) => {
                      const fLabel = config.fields.find((f) => f.id === k)?.label || k;
                      return (
                        <div key={k} className="text-[var(--sr-ink-muted)]">
                          <span className="text-[var(--sr-ink-secondary)]">{fLabel}:</span> {formatAnswerValue(v)}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
