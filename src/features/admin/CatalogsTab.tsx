import React, { useState } from 'react';
import {
  Buildings,
  Check,
  FileText,
  ListChecks,
  Plus,
  SealCheck,
  Trash,
} from '@phosphor-icons/react';
import type { ConsultationStatus, FormConfig, FundType } from '../../types/schema';
import { getDeadlineLabel, getDefaultFundsForConsejeria } from '../../utils/helpers';

interface CatalogsTabProps {
  draftConfig: FormConfig;
  onChangeConfig: (next: FormConfig) => void;
}

type SubTab = 'block1' | 'anexoi' | 'anexoii' | 'block4';

export const CatalogsTab: React.FC<CatalogsTabProps> = ({ draftConfig, onChangeConfig }) => {
  const [subTab, setSubTab] = useState<SubTab>('block1');
  const [newConsName, setNewConsName] = useState('');
  const [newConsFunds, setNewConsFunds] = useState<FundType[]>(['FEDER']);
  const [anexoIIFund, setAnexoIIFund] = useState<FundType>('FEDER');
  const [newTaParent, setNewTaParent] = useState('');
  const [newTaOe, setNewTaOe] = useState('');
  const [newTaCode, setNewTaCode] = useState('');
  const [newTaName, setNewTaName] = useState('');

  const addConsejeria = () => {
    if (!newConsName.trim()) return;
    onChangeConfig({
      ...draftConfig,
      consejerias: [
        ...draftConfig.consejerias,
        {
          id: `cons-${Date.now().toString(36)}`,
          name: newConsName.trim(),
          funds: newConsFunds.length ? newConsFunds : ['FEDER'],
          active: true,
        },
      ],
    });
    setNewConsName('');
  };

  const toggleConsejeriaFund = (consId: string, fund: FundType) => {
    onChangeConfig({
      ...draftConfig,
      consejerias: draftConfig.consejerias.map((c) => {
        if (c.id !== consId) return c;
        const current = c.funds && c.funds.length ? c.funds : getDefaultFundsForConsejeria(draftConfig, c.id);
        const exists = current.includes(fund);
        if (exists && current.length === 1) return c;
        const next = exists ? current.filter((f) => f !== fund) : [...current, fund];
        return { ...c, funds: next };
      }),
    });
  };

  const currentParents = anexoIIFund === 'FEDER' ? draftConfig.feder : draftConfig.fsePlus;
  const effectiveParent = currentParents.find((p) => p.id === newTaParent) || currentParents[0];

  const addActionTypeAnexoII = () => {
    if (!newTaName.trim()) return;
    const fallbackOe =
      currentParents.find((p) => p.id === newTaParent)?.specificObjectives[0]?.id ||
      currentParents[0]?.specificObjectives[0]?.id;
    const targetOe = newTaOe || fallbackOe;
    if (!targetOe) return;
    const code = newTaCode.trim() || 'Z';
    if (anexoIIFund === 'FEDER') {
      onChangeConfig({
        ...draftConfig,
        feder: draftConfig.feder.map((op) => ({
          ...op,
          specificObjectives: op.specificObjectives.map((oe) =>
            oe.id === targetOe
              ? {
                  ...oe,
                  actionTypes: [
                    ...oe.actionTypes,
                    { id: `${oe.id}-${Date.now().toString(36)}`, code, name: newTaName.trim(), active: true },
                  ],
                }
              : oe,
          ),
        })),
      });
    } else {
      onChangeConfig({
        ...draftConfig,
        fsePlus: draftConfig.fsePlus.map((pr) => ({
          ...pr,
          specificObjectives: pr.specificObjectives.map((oe) =>
            oe.id === targetOe
              ? {
                  ...oe,
                  actionTypes: [
                    ...oe.actionTypes,
                    { id: `${oe.id}-${Date.now().toString(36)}`, code, name: newTaName.trim(), active: true },
                  ],
                }
              : oe,
          ),
        })),
      });
    }
    setNewTaCode('');
    setNewTaName('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'block1', label: 'Marco 2028-2034 (Bloque 1)', icon: <FileText size={15} /> },
            { key: 'anexoi', label: 'Consejerías', icon: <Buildings size={15} /> },
            { key: 'anexoii', label: 'FEDER y FSE+ (Anexo II)', icon: <ListChecks size={15} /> },
            { key: 'block4', label: 'Estado y firma (Bloque 4)', icon: <SealCheck size={15} /> },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-[6px] border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                  : 'bg-white text-[var(--ja-secondary)] border-[var(--ja-border-input)] hover:border-[var(--ja-green-700)]'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {subTab === 'block1' && (
        <div className="ja-panel p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">Título principal</label>
              <input
                type="text"
                className="ja-input"
                value={draftConfig.title}
                onChange={(e) => onChangeConfig({ ...draftConfig, title: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">Organismo</label>
              <input
                type="text"
                className="ja-input"
                value={draftConfig.organismo}
                onChange={(e) => onChangeConfig({ ...draftConfig, organismo: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">Subtítulo descriptivo</label>
              <input
                type="text"
                className="ja-input"
                value={draftConfig.subtitle}
                onChange={(e) => onChangeConfig({ ...draftConfig, subtitle: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">
                Fecha límite mostrada en el lateral (informativa, sin cierre automático)
              </label>
              <input
                type="text"
                className="ja-input max-w-sm"
                value={getDeadlineLabel(draftConfig)}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block1: { ...draftConfig.block1, deadlineLabel: e.target.value },
                  })
                }
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">Texto introductorio Bloque 1</label>
              <textarea
                rows={3}
                className="ja-input"
                value={draftConfig.block1.introLead}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block1: { ...draftConfig.block1, introLead: e.target.value },
                  })
                }
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">Explicación PCNR 2028-2034</label>
              <textarea
                rows={3}
                className="ja-input"
                value={draftConfig.block1.pcnrSummary}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block1: { ...draftConfig.block1, pcnrSummary: e.target.value },
                  })
                }
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="block text-[13px] font-semibold text-[var(--ja-ink)]">Aviso provisional de reglamentos</label>
              <textarea
                rows={2}
                className="ja-input"
                value={draftConfig.block1.provisionalNotice}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block1: { ...draftConfig.block1, provisionalNotice: e.target.value },
                  })
                }
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--ja-border)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--ja-green-900)]">
                Enlaces de referencia (mostrados en el cuerpo del Bloque 1)
              </h3>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...draftConfig,
                    block1: {
                      ...draftConfig.block1,
                      referenceLinks: [
                        ...draftConfig.block1.referenceLinks,
                        {
                          id: `ref-${Date.now().toString(36)}`,
                          title: 'Nuevo documento de referencia',
                          url: 'https://commission.europa.eu',
                          description: 'Descripción breve del enlace',
                          category: 'reglamento',
                        },
                      ],
                    },
                  })
                }
                className="ja-btn-primary py-1.5 px-3 text-xs"
              >
                <Plus size={14} weight="bold" /> Añadir enlace
              </button>
            </div>
            <div className="space-y-2.5">
              {draftConfig.block1.referenceLinks.map((lnk, idx) => (
                <div
                  key={lnk.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2.5 rounded-[8px] border border-[var(--ja-border)] p-3 bg-[var(--ja-surface-alt)]"
                >
                  <input
                    type="text"
                    className="md:col-span-4 ja-input py-1.5 text-xs font-semibold"
                    value={lnk.title}
                    onChange={(e) => {
                      const next = [...draftConfig.block1.referenceLinks];
                      next[idx] = { ...lnk, title: e.target.value };
                      onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, referenceLinks: next } });
                    }}
                  />
                  <input
                    type="url"
                    className="md:col-span-4 ja-input py-1.5 text-xs font-mono-code"
                    value={lnk.url}
                    onChange={(e) => {
                      const next = [...draftConfig.block1.referenceLinks];
                      next[idx] = { ...lnk, url: e.target.value };
                      onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, referenceLinks: next } });
                    }}
                  />
                  <input
                    type="text"
                    className="md:col-span-3 ja-input py-1.5 text-xs"
                    value={lnk.description}
                    onChange={(e) => {
                      const next = [...draftConfig.block1.referenceLinks];
                      next[idx] = { ...lnk, description: e.target.value };
                      onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, referenceLinks: next } });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({
                        ...draftConfig,
                        block1: {
                          ...draftConfig.block1,
                          referenceLinks: draftConfig.block1.referenceLinks.filter((x) => x.id !== lnk.id),
                        },
                      })
                    }
                    className="md:col-span-1 flex items-center justify-center rounded-[6px] ja-badge-red"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'anexoi' && (
        <div className="ja-panel p-5 sm:p-6 space-y-5">
          <div className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[240px] space-y-1">
              <label className="block text-[13px] font-semibold">Añadir Consejería</label>
              <input
                type="text"
                className="ja-input"
                placeholder="Denominación oficial de la Consejería"
                value={newConsName}
                onChange={(e) => setNewConsName(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(['FEDER', 'FSE+'] as FundType[]).map((f) => {
                const active = newConsFunds.includes(f);
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() =>
                      setNewConsFunds((prev) =>
                        prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f],
                      )
                    }
                    className={`rounded-[6px] border px-3 py-2 text-xs font-bold ${
                      active
                        ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                        : 'bg-white border-[var(--ja-border-input)] text-[var(--ja-secondary)]'
                    }`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={addConsejeria} className="ja-btn-primary py-2.5 px-4 text-xs">
              <Plus size={14} weight="bold" /> Añadir Consejería
            </button>
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {draftConfig.consejerias.map((cons) => {
              const funds =
                cons.funds && cons.funds.length
                  ? cons.funds
                  : getDefaultFundsForConsejeria(draftConfig, cons.id);
              return (
                <div
                  key={cons.id}
                  className="rounded-[8px] border border-[var(--ja-border)] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cons.active}
                      onChange={() =>
                        onChangeConfig({
                          ...draftConfig,
                          consejerias: draftConfig.consejerias.map((c) =>
                            c.id === cons.id ? { ...c, active: !c.active } : c,
                          ),
                        })
                      }
                      className="accent-[#006837]"
                    />
                    <span
                      className={`text-sm font-semibold text-[var(--ja-ink)] ${
                        !cons.active ? 'line-through opacity-45' : ''
                      }`}
                    >
                      {cons.name}
                    </span>
                  </label>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(['FEDER', 'FSE+'] as FundType[]).map((f) => {
                      const has = funds.includes(f);
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => toggleConsejeriaFund(cons.id, f)}
                          className={`rounded-[4px] border px-2.5 py-1 text-[11px] font-bold transition ${
                            has
                              ? 'ja-badge-green border-[var(--ja-green-200)]'
                              : 'bg-white text-[var(--ja-muted)] border-[var(--ja-border)]'
                          }`}
                        >
                          {f}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'anexoii' && (
        <div className="ja-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {(['FEDER', 'FSE+'] as FundType[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setAnexoIIFund(f);
                    setNewTaParent('');
                    setNewTaOe('');
                  }}
                  className={`rounded-[6px] border px-4 py-2 text-xs font-bold ${
                    anexoIIFund === f
                      ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                      : 'bg-white border-[var(--ja-border-input)] text-[var(--ja-secondary)]'
                  }`}
                >
                  Programa {f}
                </button>
              ))}
            </div>
            <span className="text-xs text-[var(--ja-muted)]">
              Active o añada Tipos de Actuación al catálogo oficial vigente 2021-2027.
            </span>
          </div>

          <div className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <div className="md:col-span-3 space-y-1">
              <label className="block text-xs font-semibold">
                {anexoIIFund === 'FEDER' ? 'Objetivo político' : 'Prioridad'}
              </label>
              <select
                className="ja-input py-2 text-xs"
                value={effectiveParent?.id || ''}
                onChange={(e) => {
                  setNewTaParent(e.target.value);
                  setNewTaOe('');
                }}
              >
                {currentParents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code}. {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3 space-y-1">
              <label className="block text-xs font-semibold">Objetivo específico</label>
              <select
                className="ja-input py-2 text-xs"
                value={newTaOe || effectiveParent?.specificObjectives[0]?.id || ''}
                onChange={(e) => setNewTaOe(e.target.value)}
              >
                {(effectiveParent?.specificObjectives || []).map((oe) => (
                  <option key={oe.id} value={oe.id}>
                    {oe.code}. {oe.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-1 space-y-1">
              <label className="block text-xs font-semibold">Cód.</label>
              <input
                type="text"
                className="ja-input py-2 text-xs"
                placeholder="G"
                value={newTaCode}
                onChange={(e) => setNewTaCode(e.target.value)}
              />
            </div>
            <div className="md:col-span-3 space-y-1">
              <label className="block text-xs font-semibold">Nuevo Tipo de Actuación</label>
              <input
                type="text"
                className="ja-input py-2 text-xs"
                placeholder="Descripción del TA"
                value={newTaName}
                onChange={(e) => setNewTaName(e.target.value)}
              />
            </div>
            <button type="button" onClick={addActionTypeAnexoII} className="md:col-span-2 ja-btn-primary py-2.5 text-xs">
              <Plus size={14} weight="bold" /> Añadir TA
            </button>
          </div>

          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
            {currentParents.map((parent) => (
              <div key={parent.id} className="rounded-[8px] border border-[var(--ja-border)] bg-white p-4 space-y-3">
                <div className="text-sm font-bold text-[var(--ja-green-900)]">
                  {parent.code}. {parent.name}
                </div>
                {parent.specificObjectives.map((oe) => (
                  <div key={oe.id} className="pl-3.5 border-l-2 border-[var(--ja-green-200)] space-y-1.5">
                    <div className="text-xs font-bold text-[var(--ja-ink)]">
                      {oe.code}. {oe.name}
                    </div>
                    <div className="space-y-1">
                      {oe.actionTypes.map((ta) => (
                        <label
                          key={ta.id}
                          className="flex items-start gap-2 text-xs text-[var(--ja-secondary)] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={ta.active}
                            onChange={() => {
                              const toggleList = (list: typeof currentParents) =>
                                list.map((p) =>
                                  p.id !== parent.id
                                    ? p
                                    : {
                                        ...p,
                                        specificObjectives: p.specificObjectives.map((o) =>
                                          o.id !== oe.id
                                            ? o
                                            : {
                                                ...o,
                                                actionTypes: o.actionTypes.map((t) =>
                                                  t.id === ta.id ? { ...t, active: !t.active } : t,
                                                ),
                                              },
                                        ),
                                      },
                                );
                              onChangeConfig({
                                ...draftConfig,
                                ...(anexoIIFund === 'FEDER'
                                  ? { feder: toggleList(draftConfig.feder) }
                                  : { fsePlus: toggleList(draftConfig.fsePlus) }),
                              });
                            }}
                            className="mt-0.5 accent-[#006837]"
                          />
                          <span className={!ta.active ? 'line-through opacity-45' : ''}>
                            <strong className="text-[var(--ja-ink)]">{ta.code}.</strong> {ta.name}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'block4' && (
        <div className="ja-panel p-5 sm:p-6 space-y-5">
          <div className="space-y-2">
            <label className="block text-[13.5px] font-bold text-[var(--ja-ink)]">
              Estado operativo de la consulta
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: 'piloto', label: 'Entorno piloto' },
                  { key: 'abierta', label: 'Consulta abierta' },
                  { key: 'cerrada', label: 'Consulta cerrada' },
                ] as Array<{ key: ConsultationStatus; label: string }>
              ).map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => onChangeConfig({ ...draftConfig, status: st.key })}
                  className={`inline-flex items-center gap-1.5 rounded-[6px] border px-3.5 py-2 text-xs font-semibold ${
                    draftConfig.status === st.key
                      ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                      : 'bg-white border-[var(--ja-border-input)] text-[var(--ja-secondary)]'
                  }`}
                >
                  {draftConfig.status === st.key && <Check size={14} weight="bold" />}
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-semibold text-[var(--ja-ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={draftConfig.block4.enableSignedPdfUpload}
              onChange={(e) =>
                onChangeConfig({
                  ...draftConfig,
                  block4: { ...draftConfig.block4, enableSignedPdfUpload: e.target.checked },
                })
              }
              className="h-4 w-4 accent-[#006837]"
            />
            Permitir adjuntar el PDF firmado electrónicamente en la propia plataforma
          </label>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="block text-[13px] font-semibold">Texto introductorio Bloque 4</label>
              <textarea
                rows={2}
                className="ja-input"
                value={draftConfig.block4.introText}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block4: { ...draftConfig.block4, introText: e.target.value },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[13px] font-semibold">Instrucciones de firma electrónica</label>
              <textarea
                rows={2}
                className="ja-input"
                value={draftConfig.block4.signatureInstructions}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block4: { ...draftConfig.block4, signatureInstructions: e.target.value },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[13px] font-semibold">Texto de confirmación y trazabilidad</label>
              <textarea
                rows={2}
                className="ja-input"
                value={draftConfig.block4.deliveryInstructions}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block4: { ...draftConfig.block4, deliveryInstructions: e.target.value },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[13px] font-semibold">Pie de página del PDF oficial</label>
              <input
                type="text"
                className="ja-input"
                value={draftConfig.block4.pdfFooterNote}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block4: { ...draftConfig.block4, pdfFooterNote: e.target.value },
                  })
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
