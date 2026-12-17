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
    if (!newTaName.trim() || !newTaOe) return;
    const code = newTaCode.trim() || 'Z';
    if (anexoIIFund === 'FEDER') {
      onChangeConfig({
        ...draftConfig,
        feder: draftConfig.feder.map((op) => ({
          ...op,
          specificObjectives: op.specificObjectives.map((oe) =>
            oe.id === newTaOe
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
            oe.id === newTaOe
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
      {/* Navegación de catálogos */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'block1', label: 'Marco 2028-2034 (Bloque 1)', icon: <FileText size={15} /> },
            { key: 'strategies', label: 'Estrategias e Instrumentos (Bloque 2)', icon: <Compass size={15} /> },
            { key: 'anexoi', label: 'Consejerías y Centros (Anexo I)', icon: <Buildings size={15} /> },
            { key: 'anexoii', label: 'Estructura FEDER y FSE+ (Anexo II)', icon: <ListChecks size={15} /> },
            { key: 'block4', label: 'Estado y Firma Electrónica (Bloque 4)', icon: <SealCheck size={15} /> },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSubTab(tab.key)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              subTab === tab.key
                ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-700)] text-white'
                : 'border-[var(--ja-border)] bg-white text-[var(--ja-ink)] hover:border-[var(--ja-green-500)]'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Subtab 1: Bloque 1 */}
      {subTab === 'block1' && (
        <div className="ja-card p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Título principal de la consulta</label>
              <input
                type="text"
                className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
                value={draftConfig.title}
                onChange={(e) => onChangeConfig({ ...draftConfig, title: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Organismo</label>
              <input
                type="text"
                className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
                value={draftConfig.organismo}
                onChange={(e) => onChangeConfig({ ...draftConfig, organismo: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">Subtítulo descriptivo</label>
              <input
                type="text"
                className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
                value={draftConfig.subtitle}
                onChange={(e) => onChangeConfig({ ...draftConfig, subtitle: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">Texto introductorio Bloque 1</label>
              <textarea
                rows={3}
                className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
                value={draftConfig.block1.introLead}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block1: { ...draftConfig.block1, introLead: e.target.value },
                  })
                }
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">Explicación Plan Nacional y Regional de Colaboración (PCNR)</label>
              <textarea
                rows={3}
                className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
                value={draftConfig.block1.pcnrSummary}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block1: { ...draftConfig.block1, pcnrSummary: e.target.value },
                  })
                }
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">Aviso de carácter provisional de reglamentos</label>
              <textarea
                rows={2}
                className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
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

          {/* Enlaces */}
          <div className="pt-3 border-t border-[var(--ja-border)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ja-green-900)]">
                Enlaces a propuestas reglamentarias y documentación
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
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--ja-green-700)] text-white px-3 py-1.5 text-xs font-semibold"
              >
                <Plus size={14} /> Añadir enlace
              </button>
            </div>
            <div className="space-y-2.5">
              {draftConfig.block1.referenceLinks.map((lnk, idx) => (
                <div
                  key={lnk.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-xl border border-[var(--ja-border)] p-3 bg-[var(--ja-surface-alt)]"
                >
                  <input
                    type="text"
                    className="md:col-span-4 rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-1.5 text-xs font-semibold"
                    value={lnk.title}
                    onChange={(e) => {
                      const next = [...draftConfig.block1.referenceLinks];
                      next[idx] = { ...lnk, title: e.target.value };
                      onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, referenceLinks: next } });
                    }}
                  />
                  <input
                    type="url"
                    className="md:col-span-4 rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-1.5 text-xs font-mono-code"
                    value={lnk.url}
                    onChange={(e) => {
                      const next = [...draftConfig.block1.referenceLinks];
                      next[idx] = { ...lnk, url: e.target.value };
                      onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, referenceLinks: next } });
                    }}
                  />
                  <input
                    type="text"
                    className="md:col-span-3 rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-1.5 text-xs"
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
                    className="md:col-span-1 flex items-center justify-center rounded-lg text-[var(--ja-red-700)] hover:bg-[var(--ja-red-50)]"
                  >
                    <Trash size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Hitos */}
          <div className="pt-3 border-t border-[var(--ja-border)] space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ja-green-900)]">
              Hitos temporales del calendario
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {draftConfig.block1.milestones.map((m, idx) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[var(--ja-border)] p-3 bg-[var(--ja-surface-alt)] space-y-2"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="w-40 rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-1.5 text-xs font-bold text-[var(--ja-green-900)]"
                      value={m.dateLabel}
                      onChange={(e) => {
                        const next = [...draftConfig.block1.milestones];
                        next[idx] = { ...m, dateLabel: e.target.value };
                        onChangeConfig({ ...draftConfig, block1: { ...draftConfig.block1, milestones: next } });
                      }}
                    />
                    <input
                      type="text"
                      className="flex-1 rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-1.5 text-xs font-semibold"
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
                    className="w-full rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-1.5 text-xs"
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
        <div className="ja-card p-5 space-y-5">
          <div className="flex flex-wrap gap-2 items-end bg-[var(--ja-surface-alt)] border border-[var(--ja-border)] rounded-xl p-4">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-semibold mb-1">Nueva estrategia o instrumento</label>
              <input
                type="text"
                className="w-full rounded-xl border border-[var(--ja-border)] bg-white px-3 py-2 text-sm"
                placeholder="Ej. Pacto Rural Europeo / Plan Andaluz..."
                value={newStrategyName}
                onChange={(e) => setNewStrategyName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ámbito</label>
              <select
                className="rounded-xl border border-[var(--ja-border)] bg-white px-3 py-2 text-sm"
                value={newStrategyLevel}
                onChange={(e) => setNewStrategyLevel(e.target.value as StrategyLevel)}
              >
                <option value="eu">Comisión Europea</option>
                <option value="national">Planificación Nacional</option>
                <option value="regional">Planificación Regional</option>
              </select>
            </div>
            <button
              type="button"
              onClick={addStrategy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ja-green-700)] text-white px-4 py-2 text-sm font-semibold"
            >
              <Plus size={16} /> Añadir
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(
              [
                { level: 'eu', title: 'Estrategias Comisión Europea' },
                { level: 'national', title: 'Instrumentos Nacionales' },
                { level: 'regional', title: 'Instrumentos Regionales' },
              ] as const
            ).map((grp) => {
              const items = draftConfig.block2.strategies.filter((s) => s.level === grp.level);
              return (
                <div key={grp.level} className="rounded-xl border border-[var(--ja-border)] p-3.5 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[var(--ja-green-900)]">
                    {grp.title} ({items.length})
                  </div>
                  <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                    {items.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center gap-2 rounded-lg border border-[var(--ja-border)] p-2 bg-white text-xs"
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
                          className="flex-1 bg-transparent focus:outline-none"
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
                          className="text-[var(--ja-red-700)] p-1"
                        >
                          <Trash size={14} />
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
        <div className="ja-card p-5 space-y-5">
          <div className="bg-[var(--ja-surface-alt)] border border-[var(--ja-border)] rounded-xl p-4 flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-semibold mb-1">Consejería</label>
              <select
                className="w-full rounded-xl border border-[var(--ja-border)] bg-white px-3 py-2 text-xs sm:text-sm"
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
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-semibold mb-1">Nuevo Centro Directivo</label>
              <input
                type="text"
                className="w-full rounded-xl border border-[var(--ja-border)] bg-white px-3 py-2 text-sm"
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
                    className={`rounded-lg border px-2.5 py-2 text-xs font-bold ${
                      active
                        ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                        : 'bg-white border-[var(--ja-border)]'
                    }`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={addCentroDirectivo}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ja-green-700)] text-white px-4 py-2 text-sm font-semibold"
            >
              <Plus size={16} /> Añadir Centro
            </button>
          </div>

          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {draftConfig.consejerias.map((cons) => {
              const cds = draftConfig.centrosDirectivos.filter((cd) => cd.consejeriaId === cons.id);
              return (
                <div key={cons.id} className="rounded-xl border border-[var(--ja-border)] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[var(--ja-green-900)]">{cons.name}</span>
                    <span className="text-xs font-semibold text-[var(--ja-muted)]">
                      {cds.length} centros directivos
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {cds.map((cd) => (
                      <div
                        key={cd.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[var(--ja-border)] px-3 py-2 text-xs bg-white"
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
                          <span className={`truncate ${!cd.active ? 'line-through opacity-50' : ''}`}>
                            {cd.name}
                          </span>
                        </label>
                        <span className="font-mono-code text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--ja-green-100)] text-[var(--ja-green-900)] shrink-0">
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
        <div className="ja-card p-5 space-y-5">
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
                  className={`rounded-xl border px-4 py-2 text-xs font-bold ${
                    anexoIIFund === f
                      ? 'bg-[var(--ja-green-700)] text-white border-[var(--ja-green-700)]'
                      : 'bg-white border-[var(--ja-border)]'
                  }`}
                >
                  Programa {f}
                </button>
              ))}
            </div>
            <span className="text-xs text-[var(--ja-muted)]">
              Activa o desactiva Tipos de Actuación o añade nuevos al catálogo oficial.
            </span>
          </div>

          <div className="bg-[var(--ja-surface-alt)] border border-[var(--ja-border)] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold mb-1">
                {anexoIIFund === 'FEDER' ? 'Objetivo Político' : 'Prioridad'}
              </label>
              <select
                className="w-full rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-2 text-xs"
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
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold mb-1">Objetivo Específico</label>
              <select
                className="w-full rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-2 text-xs"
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
            <div className="md:col-span-1">
              <label className="block text-xs font-semibold mb-1">Cód.</label>
              <input
                type="text"
                className="w-full rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-2 text-xs"
                placeholder="G"
                value={newTaCode}
                onChange={(e) => setNewTaCode(e.target.value)}
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold mb-1">Nuevo Tipo de Actuación</label>
              <input
                type="text"
                className="w-full rounded-lg border border-[var(--ja-border)] bg-white px-2.5 py-2 text-xs"
                placeholder="Descripción del TA..."
                value={newTaName}
                onChange={(e) => setNewTaName(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={addActionTypeAnexoII}
              className="md:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--ja-green-700)] text-white px-3 py-2 text-xs font-semibold"
            >
              <Plus size={14} /> Añadir TA
            </button>
          </div>

          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
            {currentParents.map((parent) => (
              <div key={parent.id} className="rounded-xl border border-[var(--ja-border)] p-4 space-y-3">
                <div className="text-sm font-bold text-[var(--ja-green-900)]">
                  {parent.code}. {parent.name}
                </div>
                {parent.specificObjectives.map((oe) => (
                  <div key={oe.id} className="pl-3 border-l-2 border-[var(--ja-green-200)] space-y-1.5">
                    <div className="text-xs font-bold text-[var(--ja-ink)]">
                      {oe.code}. {oe.name}
                    </div>
                    <div className="space-y-1">
                      {oe.actionTypes.map((ta) => (
                        <label
                          key={ta.id}
                          className="flex items-start gap-2 text-xs text-[var(--ja-ink)] cursor-pointer"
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
                          <span className={!ta.active ? 'line-through opacity-50' : ''}>
                            <strong>{ta.code}.</strong> {ta.name}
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

      {/* Subtab 5: Bloque 4 y estado */}
      {subTab === 'block4' && (
        <div className="ja-card p-5 space-y-5">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ja-green-900)]">
              Estado operativo de la consulta
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: 'piloto', label: 'Entorno Piloto (validación DGFE)' },
                  { key: 'abierta', label: 'Consulta Abierta (Consejerías)' },
                  { key: 'cerrada', label: 'Consulta Cerrada' },
                ] as Array<{ key: ConsultationStatus; label: string }>
              ).map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => onChangeConfig({ ...draftConfig, status: st.key })}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                    draftConfig.status === st.key
                      ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-700)] text-white'
                      : 'border-[var(--ja-border)] bg-white text-[var(--ja-ink)]'
                  }`}
                >
                  {draftConfig.status === st.key && <Check size={14} weight="bold" />}
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-semibold cursor-pointer">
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
            Permitir subir el documento PDF firmado electrónicamente dentro de la propia plataforma
          </label>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Texto introductorio Bloque 4</label>
              <textarea
                rows={2}
                className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
                value={draftConfig.block4.introText}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block4: { ...draftConfig.block4, introText: e.target.value },
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Instrucciones de firma electrónica</label>
              <textarea
                rows={2}
                className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
                value={draftConfig.block4.signatureInstructions}
                onChange={(e) =>
                  onChangeConfig({
                    ...draftConfig,
                    block4: { ...draftConfig.block4, signatureInstructions: e.target.value },
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Pie legal del documento PDF exportado</label>
              <input
                type="text"
                className="w-full rounded-xl border border-[var(--ja-border)] px-3 py-2 text-sm"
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
