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
    const fallbackOe = currentParents.find((p) => p.id === newTaParent)?.specificObjectives[0]?.id
      || currentParents[0]?.specificObjectives[0]?.id;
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
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'block1', label: 'Marco 2028-2034', icon: <FileText size={14} /> },
            { key: 'strategies', label: 'Estrategias (Bloque 2)', icon: <Compass size={14} /> },
            { key: 'anexoi', label: 'Consejerías (Anexo I)', icon: <Buildings size={14} /> },
            { key: 'anexoii', label: 'FEDER y FSE+ (Anexo II)', icon: <ListChecks size={14} /> },
            { key: 'block4', label: 'Estado y Firma (Bloque 4)', icon: <SealCheck size={14} /> },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSubTab(tab.key)}
            className={`sr-chip text-xs ${subTab === tab.key ? 'sr-chip-selected' : ''}`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Subtab 1: Bloque 1 */}
      {subTab === 'block1' && (
        <div className="sr-card p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Título principal</label>
              <input
                type="text"
                className="sr-input"
                value={draftConfig.title}
                onChange={(e) => onChangeConfig({ ...draftConfig, title: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Organismo</label>
              <input
                type="text"
                className="sr-input"
                value={draftConfig.organismo}
                onChange={(e) => onChangeConfig({ ...draftConfig, organismo: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Subtítulo descriptivo</label>
              <input
                type="text"
                className="sr-input"
                value={draftConfig.subtitle}
                onChange={(e) => onChangeConfig({ ...draftConfig, subtitle: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Texto introductorio Bloque 1</label>
              <textarea
                rows={3}
                className="sr-input"
                value={draftConfig.block1.introLead}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block1: { ...draftConfig.block1, introLead: e.target.value },
                  })
                }
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Explicación PCNR 2028-2034</label>
              <textarea
                rows={3}
                className="sr-input"
                value={draftConfig.block1.pcnrSummary}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block1: { ...draftConfig.block1, pcnrSummary: e.target.value },
                  })
                }
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Aviso provisional de reglamentos</label>
              <textarea
                rows={2}
                className="sr-input"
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

          <div className="pt-4 border-t border-[var(--sr-border)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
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
                className="sr-btn-primary"
              >
                <Plus size={13} weight="bold" /> Añadir enlace
              </button>
            </div>
            <div className="space-y-2.5">
              {draftConfig.block1.referenceLinks.map((lnk, idx) => (
                <div
                  key={lnk.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2.5 rounded-[10px] border border-[var(--sr-border)] p-3 bg-[var(--sr-bg-surface)]"
                >
                  <input
                    type="text"
                    className="md:col-span-4 sr-input py-1.5 text-xs font-medium"
                    value={lnk.title}
                    onChange={(e) => {
                      const next = [...draftConfig.block1.referenceLinks];
                      next[idx] = { ...lnk, title: e.target.value };
                      onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, referenceLinks: next } });
                    }}
                  />
                  <input
                    type="url"
                    className="md:col-span-4 sr-input py-1.5 text-xs font-mono-code"
                    value={lnk.url}
                    onChange={(e) => {
                      const next = [...draftConfig.block1.referenceLinks];
                      next[idx] = { ...lnk, url: e.target.value };
                      onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, referenceLinks: next } });
                    }}
                  />
                  <input
                    type="text"
                    className="md:col-span-3 sr-input py-1.5 text-xs"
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
                    className="md:col-span-1 flex items-center justify-center rounded-[8px] sr-badge-red"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--sr-border)] space-y-3">
            <h3 className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
              Hitos temporales del calendario
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {draftConfig.block1.milestones.map((m, idx) => (
                <div
                  key={m.id}
                  className="rounded-[10px] border border-[var(--sr-border)] p-3.5 bg-[var(--sr-bg-surface)] space-y-2"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="w-40 sr-input py-1.5 text-xs font-mono-code text-[var(--ja-accent)]"
                      value={m.dateLabel}
                      onChange={(e) => {
                        const next = [...draftConfig.block1.milestones];
                        next[idx] = { ...m, dateLabel: e.target.value };
                        onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, milestones: next } });
                      }}
                    />
                    <input
                      type="text"
                      className="flex-1 sr-input py-1.5 text-xs font-medium"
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
                    className="sr-input py-1.5 text-xs"
                    value={m.description || ''}
                    placeholder="Descripción del hito..."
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

      {/* Subtab 2: Estrategias Bloque 2 */}
      {subTab === 'strategies' && (
        <div className="sr-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap gap-3 items-end rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4">
            <div className="flex-1 min-w-[220px] space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Nueva estrategia o instrumento</label>
              <input
                type="text"
                className="sr-input"
                placeholder="Ej. Pacto Rural Europeo / Plan Andaluz..."
                value={newStrategyName}
                onChange={(e) => setNewStrategyName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Ámbito</label>
              <select
                className="sr-input w-auto"
                value={newStrategyLevel}
                onChange={(e) => setNewStrategyLevel(e.target.value as StrategyLevel)}
              >
                <option value="eu">Comisión Europea</option>
                <option value="national">Planificación Nacional</option>
                <option value="regional">Planificación Regional</option>
              </select>
            </div>
            <button type="button" onClick={addStrategy} className="sr-btn-primary py-2.5 px-4">
              <Plus size={14} weight="bold" /> Añadir
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(
              [
                { level: 'eu', title: 'Comisión Europea' },
                { level: 'national', title: 'Instrumentos Nacionales' },
                { level: 'regional', title: 'Instrumentos Regionales' },
              ] as const
            ).map((grp) => {
              const items = draftConfig.block2.strategies.filter((s) => s.level === grp.level);
              return (
                <div key={grp.level} className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 space-y-2.5">
                  <div className="text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
                    {grp.title} ({items.length})
                  </div>
                  <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                    {items.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center gap-2 rounded-[8px] border border-[var(--sr-border)] p-2 bg-[var(--sr-bg-input)] text-xs"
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
                          className="accent-[#2dd47c]"
                        />
                        <input
                          type="text"
                          className="flex-1 bg-transparent text-[var(--sr-ink)] focus:outline-none"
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
                          className="p-1 rounded-[5px] sr-badge-red"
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

      {/* Subtab 3: Anexo I */}
      {subTab === 'anexoi' && (
        <div className="sr-card p-5 sm:p-6 space-y-5">
          <div className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px] space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Consejería</label>
              <select
                className="sr-input text-xs sm:text-sm"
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
            <div className="flex-1 min-w-[200px] space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Nuevo Centro Directivo</label>
              <input
                type="text"
                className="sr-input"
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
                    className={`sr-chip font-mono-code font-semibold py-2 ${active ? 'sr-chip-selected' : ''}`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={addCentroDirectivo} className="sr-btn-primary py-2.5 px-4">
              <Plus size={14} weight="bold" /> Añadir Centro
            </button>
          </div>

          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {draftConfig.consejerias.map((cons) => {
              const cds = draftConfig.centrosDirectivos.filter((cd) => cd.consejeriaId === cons.id);
              return (
                <div key={cons.id} className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--sr-ink)]">{cons.name}</span>
                    <span className="text-[11px] font-mono-code text-[var(--sr-ink-muted)] tabular-nums">
                      {cds.length} centros
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {cds.map((cd) => (
                      <div
                        key={cd.id}
                        className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--sr-border)] px-3 py-2 text-xs bg-[var(--sr-bg-input)]"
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
                            className="accent-[#2dd47c]"
                          />
                          <span className={`truncate text-[var(--sr-ink-secondary)] ${!cd.active ? 'line-through opacity-45' : ''}`}>
                            {cd.name}
                          </span>
                        </label>
                        <span className="font-mono-code text-[10px] px-2 py-0.5 rounded-[5px] sr-badge-ok shrink-0">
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

      {/* Subtab 4: Anexo II */}
      {subTab === 'anexoii' && (
        <div className="sr-card p-5 sm:p-6 space-y-5">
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
                  className={`sr-chip font-mono-code font-semibold ${anexoIIFund === f ? 'sr-chip-selected' : ''}`}
                >
                  Programa {f}
                </button>
              ))}
            </div>
            <span className="text-xs text-[var(--sr-ink-muted)]">
              Active o añada Tipos de Actuación al catálogo oficial.
            </span>
          </div>

          <div className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <div className="md:col-span-3 space-y-1">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">
                {anexoIIFund === 'FEDER' ? 'Objetivo Político' : 'Prioridad'}
              </label>
              <select
                className="sr-input py-2 text-xs"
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
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Objetivo Específico</label>
              <select
                className="sr-input py-2 text-xs"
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
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Cód.</label>
              <input
                type="text"
                className="sr-input py-2 text-xs font-mono-code"
                placeholder="G"
                value={newTaCode}
                onChange={(e) => setNewTaCode(e.target.value)}
              />
            </div>
            <div className="md:col-span-3 space-y-1">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Nuevo Tipo de Actuación</label>
              <input
                type="text"
                className="sr-input py-2 text-xs"
                placeholder="Descripción del TA..."
                value={newTaName}
                onChange={(e) => setNewTaName(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={addActionTypeAnexoII}
              className="md:col-span-2 sr-btn-primary py-2.5"
            >
              <Plus size={13} weight="bold" /> Añadir TA
            </button>
          </div>

          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
            {currentParents.map((parent) => (
              <div key={parent.id} className="rounded-[12px] border border-[var(--sr-border)] bg-[var(--sr-bg-surface)] p-4 space-y-3">
                <div className="text-sm font-semibold text-[var(--sr-ink)]">
                  {parent.code}. {parent.name}
                </div>
                {parent.specificObjectives.map((oe) => (
                  <div key={oe.id} className="pl-3.5 border-l border-[var(--sr-border-strong)] space-y-1.5">
                    <div className="text-xs font-mono-code text-[var(--ja-accent)]">
                      {oe.code}. {oe.name}
                    </div>
                    <div className="space-y-1.5">
                      {oe.actionTypes.map((ta) => (
                        <label
                          key={ta.id}
                          className="flex items-start gap-2 text-xs text-[var(--sr-ink-secondary)] cursor-pointer hover:text-[var(--sr-ink)]"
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
                            className="mt-0.5 accent-[#2dd47c]"
                          />
                          <span className={!ta.active ? 'line-through opacity-45' : ''}>
                            <strong className="text-[var(--sr-ink)]">{ta.code}.</strong> {ta.name}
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

      {/* Subtab 5: Bloque 4 */}
      {subTab === 'block4' && (
        <div className="sr-card p-5 sm:p-6 space-y-6">
          <div className="space-y-2.5">
            <label className="block text-[11px] font-mono-code uppercase tracking-[0.06em] text-[var(--ja-accent)]">
              Estado operativo de la consulta
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: 'piloto', label: 'Entorno Piloto' },
                  { key: 'abierta', label: 'Consulta Abierta' },
                  { key: 'cerrada', label: 'Consulta Cerrada' },
                ] as Array<{ key: ConsultationStatus; label: string }>
              ).map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => onChangeConfig({ ...draftConfig, status: st.key })}
                  className={`sr-chip ${draftConfig.status === st.key ? 'sr-chip-selected' : ''}`}
                >
                  {draftConfig.status === st.key && <Check size={13} weight="bold" />}
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--sr-ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={draftConfig.block4.enableSignedPdfUpload}
              onChange={(e) =>
                onChangeConfig({
                  ...draftConfig,
                  block4: { ...draftConfig.block4, enableSignedPdfUpload: e.target.checked },
                })
              }
              className="h-4 w-4 accent-[#2dd47c]"
            />
            Permitir subir el PDF firmado electrónicamente en la plataforma
          </label>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Texto introductorio Bloque 4</label>
              <textarea
                rows={2}
                className="sr-input"
                value={draftConfig.block4.introText}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block4: { ...draftConfig.block4, introText: e.target.value },
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Instrucciones de firma electrónica</label>
              <textarea
                rows={2}
                className="sr-input"
                value={draftConfig.block4.signatureInstructions}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block4: { ...draftConfig.block4, signatureInstructions: e.target.value },
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--sr-ink-secondary)]">Pie legal del PDF exportado</label>
              <input
                type="text"
                className="sr-input"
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
