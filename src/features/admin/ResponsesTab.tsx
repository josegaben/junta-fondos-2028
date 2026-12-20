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
import { formatAnswerValue, formatDateEs, getDecisionLabel } from '../../utils/helpers';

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
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Consultas registradas', val: kpis.total },
          { label: 'Confirmadas', val: kpis.confirmed },
          { label: 'Con PDF firmado', val: kpis.signed },
          { label: 'Actuaciones recopiladas', val: kpis.totalActions },
        ].map((k) => (
          <div key={k.label} className="ja-panel p-4">
            <div className="text-xs text-[var(--ja-muted)]">{k.label}</div>
            <div className="font-display font-bold text-2xl text-[var(--ja-green-900)] mt-1 tabular-nums">
              {k.val}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button type="button" onClick={handleSeedDemos} disabled={seeding} className="ja-btn-secondary text-xs">
          <Sparkle size={14} className="text-[var(--ja-green-700)]" />
          {seeding ? 'Cargando…' : 'Cargar 3 ejemplos piloto'}
        </button>
        <button type="button" onClick={() => void onRefresh()} disabled={loading} className="ja-btn-secondary text-xs">
          <ArrowsClockwise size={14} />
          Actualizar
        </button>
        <button
          type="button"
          onClick={() => exportConsolidatedDatasetExcel(responses, config)}
          className="ja-btn-primary py-2 px-4 text-xs"
        >
          <Database size={15} weight="bold" />
          Exportar Dataset consolidado (.xlsx)
        </button>
      </div>

      <div className="ja-panel p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-sm text-[var(--ja-ink)]">
            Cobertura por Consejería (Anexo I)
          </h3>
          <span className="text-xs text-[var(--ja-muted)]">Centros con respuesta / total</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {coverageByConsejeria.map((item) => {
            const pct = item.totalCentros
              ? Math.min(100, Math.round((item.respondedCentros / item.totalCentros) * 100))
              : 0;
            return (
              <div
                key={item.id}
                className="rounded-[6px] border border-[var(--ja-border)] p-3 bg-[var(--ja-surface-alt)] space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--ja-ink)] line-clamp-2">{item.name}</span>
                  <span className="font-mono-code font-semibold text-[var(--ja-green-900)] shrink-0 tabular-nums">
                    {item.respondedCentros}/{item.totalCentros}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--ja-border)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--ja-green-700)] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="ja-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <MagnifyingGlass
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ja-muted)]"
            />
            <input
              type="text"
              className="ja-input pl-9 py-2 text-sm"
              placeholder="Buscar por código, Consejería, Centro o responsable"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="ja-input w-auto py-2 text-sm"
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
            className="ja-input w-auto py-2 text-sm"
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
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--ja-border)] text-xs font-semibold text-[var(--ja-muted)]">
                <th className="py-2.5 pr-3">Código</th>
                <th className="py-2.5 pr-3">Consejería / Centro Directivo</th>
                <th className="py-2.5 pr-3">Fondos</th>
                <th className="py-2.5 pr-3">Volumen</th>
                <th className="py-2.5 pr-3">Estado</th>
                <th className="py-2.5 pr-3">Actualizado</th>
                <th className="py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ja-border)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[var(--ja-muted)]">
                    No hay consultas que coincidan con el filtro actual.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-[var(--ja-surface-alt)]">
                    <td className="py-3 pr-3 font-mono-code text-xs font-semibold text-[var(--ja-green-900)] whitespace-nowrap">
                      {r.traceCode}
                      {r.isDemo && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded ja-badge-amber">DEMO</span>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[var(--ja-ink)]">
                        {r.respondent.customCentroDirectivo || r.respondent.centroDirectivoName || '—'}
                      </div>
                      <div className="text-xs text-[var(--ja-muted)]">
                        {r.respondent.consejeriaName} · {r.respondent.contactName}
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-xs font-semibold text-[var(--ja-secondary)]">
                      {r.respondent.selectedFunds.join(' + ')}
                    </td>
                    <td className="py-3 pr-3 text-xs text-[var(--ja-secondary)] tabular-nums">
                      {r.actions.length} act. · {r.alignments.length} OE
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-[4px] ${
                          r.status === 'firmada'
                            ? 'ja-badge-green'
                            : r.status === 'enviada'
                              ? 'ja-badge-blue'
                              : 'ja-badge-amber'
                        }`}
                      >
                        {r.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-xs text-[var(--ja-muted)] tabular-nums whitespace-nowrap">
                      {formatDateEs(r.updatedAt)}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelected(r)}
                          className="p-1.5 rounded-[6px] border border-[var(--ja-border)] hover:bg-white"
                          title="Ver detalle"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => exportResponseToPdf(r, config)}
                          className="p-1.5 rounded-[6px] border border-[var(--ja-border)] hover:bg-white text-[var(--ja-green-700)]"
                          title="Descargar PDF"
                        >
                          <FilePdf size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => exportSingleResponseExcel(r, config)}
                          className="p-1.5 rounded-[6px] border border-[var(--ja-border)] hover:bg-white text-[var(--ja-green-700)]"
                          title="Descargar Excel"
                        >
                          <FileXls size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(r.id)}
                          className="p-1.5 rounded-[6px] ja-badge-red"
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

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-[10px] border border-[var(--ja-border)] max-w-3xl w-full max-h-[88vh] flex flex-col shadow-xl">
            <div className="px-6 py-4 border-b border-[var(--ja-border)] flex items-center justify-between">
              <div>
                <div className="font-mono-code text-xs font-semibold text-[var(--ja-green-700)]">
                  {selected.traceCode}
                </div>
                <h4 className="font-display font-bold text-base text-[var(--ja-ink)] mt-0.5">
                  {selected.respondent.customCentroDirectivo || selected.respondent.centroDirectivoName}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-[6px] text-[var(--ja-muted)] hover:bg-[#edf1ee]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm">
              <div className="rounded-[8px] bg-[var(--ja-surface-alt)] border border-[var(--ja-border)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div><strong>Consejería:</strong> {selected.respondent.consejeriaName}</div>
                <div><strong>Responsable:</strong> {selected.respondent.contactName} ({selected.respondent.contactRole})</div>
                <div><strong>Correo:</strong> {selected.respondent.contactEmail}</div>
                <div><strong>Fondos:</strong> {selected.respondent.selectedFunds.join(' y ')}</div>
              </div>

              {selected.signedPdf && (
                <div className="rounded-[8px] border border-[var(--ja-green-200)] bg-[var(--ja-green-50)] p-3.5 flex items-center justify-between">
                  <span className="text-xs">PDF firmado: <strong>{selected.signedPdf.filename}</strong></span>
                  <a
                    href={`/api/signed-pdf?traceCode=${encodeURIComponent(selected.traceCode)}`}
                    className="ja-btn-primary py-1.5 px-3 text-xs"
                  >
                    Descargar PDF firmado
                  </a>
                </div>
              )}

              <div className="space-y-2">
                <h5 className="text-xs font-bold text-[var(--ja-green-900)]">
                  Alineación estratégica ({selected.alignments.length})
                </h5>
                {selected.alignments.map((al) => (
                  <div key={al.id} className="rounded-[6px] border border-[var(--ja-border)] p-3 text-xs">
                    <div className="font-semibold text-[var(--ja-ink)]">[{al.fund}] {al.oeLabel}</div>
                    <div className="text-[var(--ja-secondary)] mt-1">
                      UE: {al.euStrategies.join(', ') || '—'} · Nacional: {al.nationalInstruments.join(', ') || '—'} · Andalucía: {al.regionalInstruments.join(', ') || '—'}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <h5 className="text-xs font-bold text-[var(--ja-green-900)]">
                  Actuaciones ({selected.actions.length})
                </h5>
                {selected.actions.map((act) => (
                  <div key={act.id} className="rounded-[6px] border border-[var(--ja-border)] p-3 text-xs space-y-1">
                    <div className="font-semibold text-[var(--ja-ink)]">
                      [{act.fund}] {getDecisionLabel(config, act.decision)} · {act.taLabel || 'Nueva actuación'}
                    </div>
                    {Object.entries(act.fieldValues).map(([k, v]) => {
                      const fLabel = config.fields.find((f) => f.id === k)?.label || k;
                      return (
                        <div key={k} className="text-[var(--ja-secondary)]">
                          <strong>{fLabel}:</strong> {formatAnswerValue(v)}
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
