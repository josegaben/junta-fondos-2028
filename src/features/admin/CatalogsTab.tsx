import React, { useState } from 'react';
import {
  Buildings,
  Check,
  Compass,
  FileText,
  ListChecks,
  Plus,
  SealCheck,
  Trash,
} from '@phosphor-icons/react';
import type {
  ConsultationStatus,
  FormConfig,
  FundType,
  StrategyLevel,
} from '../../types/schema';

interface CatalogsTabProps {
  draftConfig: FormConfig;
  onChangeConfig: (next: FormConfig) => void;
}

type SubTab = 'block1' | 'strategies' | 'anexoi' | 'anexoii' | 'block4';

export const CatalogsTab: React.FC<CatalogsTabProps> = ({
  draftConfig,
  onChangeConfig,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('block1');
  const [newStrategyName, setNewStrategyName] = useState('');
  const [newStrategyLevel, setNewStrategyLevel] = useState<StrategyLevel>('eu');
  const [newCentroName, setNewCentroName] = useState('');
  const [newCentroCons, setNewCentroCons] = useState(draftConfig.consejerias[0]?.id || '');
  const [newCentroFunds, setNewCentroFunds] = useState<FundType[]>(['FEDER']);
  const [anexoIIFund, setAnexoIIFund] = useState<FundType>('FEDER');
  const [newTaParent, setNewTaParent] = useState('');
  const [newTaOe, setNewTaOe] = useState('');
  const [newTaCode, setNewTaCode] = useState('');
  const [newTaName, setNewTaName] = useState('');

  const addStrategy = () => {
    if (!newStrategyName.trim()) return;
    const list = draftConfig.block2.strategies;
    const nextOrder = list.filter((s) => s.level === newStrategyLevel).length + 1;
    onChangeConfig({
      ...draftConfig,
      block2: {
        ...draftConfig.block2,
        strategies: [
          ...list,
          {
            id: `st-${Date.now().toString(36)}`,
            level: newStrategyLevel,
            name: newStrategyName.trim(),
            active: true,
            order: nextOrder,
          },
        ],
      },
    });
    setNewStrategyName('');
  };

  const addCentroDirectivo = () => {
    if (!newCentroName.trim() || !newCentroCons) return;
    onChangeConfig({
      ...draftConfig,
      centrosDirectivos: [
        ...draftConfig.centrosDirectivos,
        {
          id: `cd-${Date.now().toString(36)}`,
          name: newCentroName.trim(),
          consejeriaId: newCentroCons,
          funds: newCentroFunds.length ? newCentroFunds : ['FEDER'],
          active: true,
        },
      ],
    });
    setNewCentroName('');
  };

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

  const currentParents = anexoIIFund === 'FEDER' ? draftConfig.feder : draftConfig.fsePlus;
  const effectiveParent = currentParents.find((p) => p.id === newTaParent) || currentParents[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'block1', label: 'Marco 2028-2034 (Bloque 1)', icon: <FileText size={15} /> },
            { key: 'strategies', label: 'Estrategias (Bloque 2)', icon: <Compass size={15} /> },
            { key: 'anexoi', label: 'Consejerías (Anexo I)', icon: <Buildings size={15} /> },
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
                Enlaces de referencia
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

          <div className="pt-4 border-t border-[var(--ja-border)] space-y-3">
            <h3 className="text-sm font-bold text-[var(--ja-green-900)]">Hitos del calendario</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {draftConfig.block1.milestones.map((m, idx) => (
                <div
                  key={m.id}
                  className="rounded-[8px] border border-[var(--ja-border)] p-3.5 bg-[var(--ja-surface-alt)] space-y-2"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="w-40 ja-input py-1.5 text-xs font-bold text-[var(--ja-green-900)]"
                      value={m.dateLabel}
                      onChange={(e) => {
                        const next = [...draftConfig.block1.milestones];
                        next[idx] = { ...m, dateLabel: e.target.value };
                        onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, milestones: next } });
                      }}
                    />
                    <input
                      type="text"
                      className="flex-1 ja-input py-1.5 text-xs font-semibold"
                      value={m.title}
                      onChange={(e) => {
                        const next = [...draftConfig.block1.milestones];
                        next[idx] = { ...m, title: e.target.value };
                        onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, milestones: next } });
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    className="ja-input py-1.5 text-xs"
                    value={m.description || ''}
                    placeholder="Descripción del hito"
                    onChange={(e) => {
                      const next = [...draftConfig.block1.milestones];
                      next[idx] = { ...m, description: e.target.value };
                      onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, milestones: next } });
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'strategies' && (
        <div className="ja-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap gap-3 items-end rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4">
            <div className="flex-1 min-w-[220px] space-y-1">
              <label className="block text-[13px] font-semibold">Nueva estrategia o instrumento</label>
              <input
                type="text"
                className="ja-input"
                placeholder="Ej. Pacto Rural Europeo / Plan Andaluz..."
                value={newStrategyName}
                onChange={(e) => setNewStrategyName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[13px] font-semibold">Ámbito</label>
              <select
                className="ja-input w-auto"
                value={newStrategyLevel}
                onChange={(e) => setNewStrategyLevel(e.target.value as StrategyLevel)}
              >
                <option value="eu">Comisión Europea</option>
                <option value="national">Planificación nacional</option>
                <option value="regional">Planificación en Andalucía</option>
              </select>
            </div>
            <button type="button" onClick={addStrategy} className="ja-btn-primary py-2.5 px-4 text-sm">
              <Plus size={15} weight="bold" /> Añadir
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(
              [
                { level: 'eu', title: 'Comisión Europea' },
                { level: 'national', title: 'Planificación nacional' },
                { level: 'regional', title: 'Planificación en Andalucía' },
              ] as const
            ).map((grp) => {
              const items = draftConfig.block2.strategies.filter((s) => s.level === grp.level);
              return (
                <div key={grp.level} className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 space-y-2.5">
                  <div className="text-[13px] font-bold text-[var(--ja-green-900)]">
                    {grp.title} ({items.length})
                  </div>
                  <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                    {items.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center gap-2 rounded-[6px] border border-[var(--ja-border)] p-2 bg-white text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={st.active}
                          onChange={() =>
                            onChangeConfig({
                              ...draftConfig,
                              block2: {
                                ...draftConfig.block2,
                                strategies: draftConfig.block2.strategies.map((x) =>
                                  x.id === st.id ? { ...x, active: !x.active } : x,
                                ),
                              },
                            })
                          }
                          className="accent-[#006837]"
                        />
                        <input
                          type="text"
                          className="flex-1 bg-transparent text-[var(--ja-ink)] focus:outline-none"
                          value={st.name}
                          onChange={(e) =>
                            onChangeConfig({
                              ...draftConfig,
                              block2: {
                                ...draftConfig.block2,
                                strategies: draftConfig.block2.strategies.map((x) =>
                                  x.id === st.id ? { ...x, name: e.target.value } : x,
                                ),
                              },
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChangeConfig({
                              ...draftConfig,
                              block2: {
                                ...draftConfig.block2,
                                strategies: draftConfig.block2.strategies.filter((x) => x.id !== st.id),
                              },
                            })
                          }
                          className="p-1 rounded ja-badge-red"
                        >
                          <Trash size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'anexoi' && (
        <div className="ja-panel p-5 sm:p-6 space-y-5">
          <div className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px] space-y-1">
              <label className="block text-[13px] font-semibold">Consejería</label>
              <select
                className="ja-input text-xs sm:text-sm"
                value={newCentroCons}
                onChange={(e) => setNewCentroCons(e.target.value)}
              >
                {draftConfig.consejerias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-[200px] space-y-1">
              <label className="block text-[13px] font-semibold">Nuevo Centro Directivo</label>
              <input
                type="text"
                className="ja-input"
                placeholder="Nombre del Centro Directivo u organismo"
                value={newCentroName}
                onChange={(e) => setNewCentroName(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(['FEDER', 'FSE+'] as FundType[]).map((f) => {
                const active = newCentroFunds.includes(f);
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() =>
                      setNewCentroFunds((prev) =>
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
            <button type="button" onClick={addCentroDirectivo} className="ja-btn-primary py-2.5 px-4 text-xs">
              <Plus size={14} weight="bold" /> Añadir centro
            </button>
          </div>

          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {draftConfig.consejerias.map((cons) => {
              const cds = draftConfig.centrosDirectivos.filter((cd) => cd.consejeriaId === cons.id);
              return (
                <div key={cons.id} className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--ja-green-900)]">{cons.name}</span>
                    <span className="text-xs font-semibold text-[var(--ja-muted)] tabular-nums">
                      {cds.length} centros
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {cds.map((cd) => (
                      <div
                        key={cd.id}
                        className="flex items-center justify-between gap-2 rounded-[6px] border border-[var(--ja-border)] px-3 py-2 text-xs bg-white"
                      >
                        <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cd.active}
                            onChange={() =>
                              onChangeConfig({
                                ...draftConfig,
                                centrosDirectivos: draftConfig.centrosDirectivos.map((x) =>
                                  x.id === cd.id ? { ...x, active: !x.active } : x,
                                ),
                              })
                            }
                            className="accent-[#006837]"
                          />
                          <span className={`truncate text-[var(--ja-ink)] ${!cd.active ? 'line-through opacity-45' : ''}`}>
                            {cd.name}
                          </span>
                        </label>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-[4px] ja-badge-green shrink-0">
                          {cd.funds.join('+')}
                        </span>
                      </div>
                    ))}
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
              Active o añada Tipos de Actuación al catálogo oficial.
            </span>
          </div>

          <div className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <div className="md:col-span-3 space-y-1">
              <label className="block text-xs font-semibold">
                {anexoIIFund === 'FEDER' ? 'Objetivo Político' : 'Prioridad'}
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
              <label className="block text-xs font-semibold">Objetivo Específico</label>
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
              <label className="block text-[13px] font-semibold">Pie legal del documento PDF</label>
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
