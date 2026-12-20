import React, { useMemo } from 'react';
import {
  ArrowRight,
  ArrowSquareOut,
  Check,
  Info,
  WarningCircle,
} from '@phosphor-icons/react';
import { DynamicFieldRenderer } from '../../components/DynamicFieldRenderer';
import type {
  ConsultationResponse,
  FieldAnswerValue,
  FormConfig,
  FundType,
} from '../../types/schema';
import { getActiveFieldsForBlock, isFieldMissing } from '../../utils/helpers';

interface Block1IntroAndIdProps {
  config: FormConfig;
  response: ConsultationResponse;
  statusMeta: { label: string; cls: string };
  onUpdateRespondent: (patch: Partial<ConsultationResponse['respondent']>) => void;
  onUpdateBlock1Answer: (fieldId: string, val: FieldAnswerValue) => void;
  onNext: () => void;
  showValidationErrors: boolean;
}

export const Block1IntroAndId: React.FC<Block1IntroAndIdProps> = ({
  config,
  response,
  statusMeta,
  onUpdateRespondent,
  onUpdateBlock1Answer,
  onNext,
  showValidationErrors,
}) => {
  const activeConsejerias = useMemo(
    () => config.consejerias.filter((c) => c.active),
    [config.consejerias],
  );

  const filteredCentros = useMemo(() => {
    if (!response.respondent.consejeriaId) return [];
    return config.centrosDirectivos.filter(
      (cd) => cd.active && cd.consejeriaId === response.respondent.consejeriaId,
    );
  }, [config.centrosDirectivos, response.respondent.consejeriaId]);

  const block1Fields = useMemo(() => getActiveFieldsForBlock(config, 'block1'), [config]);

  const handleSelectConsejeria = (consejeriaId: string) => {
    const found = activeConsejerias.find((c) => c.id === consejeriaId);
    onUpdateRespondent({
      consejeriaId,
      consejeriaName: found?.name || '',
      centroDirectivoId: '',
      centroDirectivoName: '',
      customCentroDirectivo: '',
    });
  };

  const handleSelectCentro = (centroId: string) => {
    if (centroId === '__otro__') {
      onUpdateRespondent({
        centroDirectivoId: '__otro__',
        centroDirectivoName: 'Otro Centro Directivo',
        selectedFunds: ['FEDER'],
      });
      return;
    }
    const cd = config.centrosDirectivos.find((c) => c.id === centroId);
    onUpdateRespondent({
      centroDirectivoId: centroId,
      centroDirectivoName: cd?.name || '',
      customCentroDirectivo: '',
      selectedFunds: cd && cd.funds.length > 0 ? [...cd.funds] : ['FEDER'],
    });
  };

  const toggleFund = (fund: FundType) => {
    const current = response.respondent.selectedFunds;
    const exists = current.includes(fund);
    if (exists && current.length === 1) return;
    const next = exists ? current.filter((f) => f !== fund) : [...current, fund];
    onUpdateRespondent({ selectedFunds: next });
  };

  return (
    <div className="space-y-6">
      {/* Encabezado directo y claro — sin hero inflado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[var(--ja-border)]">
        <div className="space-y-1.5 max-w-4xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-[4px] ${statusMeta.cls}`}>
              {statusMeta.label}
            </span>
            <span className="text-xs text-[var(--ja-muted)]">
              Periodo 2028-2034 · FEDER y FSE+ · Autoguardado continuo
            </span>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-[28px] leading-tight text-[var(--ja-ink)]">
            {config.title.replace('2028-2034', '2028\u20112034')}
          </h1>
          <p className="text-[15px] text-[var(--ja-secondary)] leading-relaxed">
            Identifique su órgano gestor y la persona responsable. En los siguientes pasos indicará los planes
            estratégicos aplicables y las actuaciones que propone mantener, modificar, eliminar o incorporar.
          </p>
        </div>
      </div>

      {/* Layout Form-First: 8 cols formulario inmediato + 4 cols contexto oficial */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna principal: FORMULARIO visible arriba del pliegue */}
        <section className="lg:col-span-8 ja-panel p-6 sm:p-7 space-y-6">
          <div className="border-b border-[var(--ja-border)] pb-4">
            <h2 className="font-display font-bold text-lg text-[var(--ja-ink)]">
              1. Identificación del órgano gestor
            </h2>
            <p className="text-[13.5px] text-[var(--ja-muted)] mt-0.5">
              Los campos marcados con <span className="text-[var(--ja-red-ink)] font-semibold">*</span> son obligatorios para avanzar al paso 2.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-[14.5px] font-semibold text-[var(--ja-ink)]">
                Consejería <span className="text-[var(--ja-red-ink)]">*</span>
              </label>
              <select
                className="ja-input"
                style={
                  showValidationErrors && !response.respondent.consejeriaId
                    ? { borderColor: 'var(--ja-red-ink)' }
                    : undefined
                }
                value={response.respondent.consejeriaId}
                onChange={(e) => handleSelectConsejeria(e.target.value)}
              >
                <option value="">Seleccione su Consejería</option>
                {activeConsejerias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {showValidationErrors && !response.respondent.consejeriaId && (
                <p className="text-[13px] font-medium" style={{ color: 'var(--ja-red-ink)' }}>
                  Seleccione una Consejería.
                </p>
              )}
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-[14.5px] font-semibold text-[var(--ja-ink)]">
                Centro Directivo u organismo (Anexo I) <span className="text-[var(--ja-red-ink)]">*</span>
              </label>
              <select
                disabled={!response.respondent.consejeriaId}
                className="ja-input"
                style={
                  showValidationErrors && !response.respondent.centroDirectivoId
                    ? { borderColor: 'var(--ja-red-ink)' }
                    : undefined
                }
                value={response.respondent.centroDirectivoId}
                onChange={(e) => handleSelectCentro(e.target.value)}
              >
                <option value="">
                  {response.respondent.consejeriaId
                    ? 'Seleccione su Centro Directivo'
                    : 'Elija primero una Consejería'}
                </option>
                {filteredCentros.map((cd) => (
                  <option key={cd.id} value={cd.id}>
                    {cd.name} ({cd.funds.join(' + ')})
                  </option>
                ))}
                <option value="__otro__">Otro Centro Directivo no incluido en la lista</option>
              </select>
              {showValidationErrors && !response.respondent.centroDirectivoId && (
                <p className="text-[13px] font-medium" style={{ color: 'var(--ja-red-ink)' }}>
                  Seleccione un Centro Directivo.
                </p>
              )}
            </div>

            {response.respondent.centroDirectivoId === '__otro__' && (
              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-[14.5px] font-semibold text-[var(--ja-ink)]">
                  Nombre del Centro Directivo u organismo <span className="text-[var(--ja-red-ink)]">*</span>
                </label>
                <input
                  type="text"
                  className="ja-input"
                  placeholder="Indique la denominación oficial completa"
                  value={response.respondent.customCentroDirectivo || ''}
                  onChange={(e) => onUpdateRespondent({ customCentroDirectivo: e.target.value })}
                />
              </div>
            )}
          </div>

          {/* Fondos aplicables */}
          <div className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 space-y-2.5">
            <div className="text-[14px] font-semibold text-[var(--ja-ink)]">
              Programas que gestiona su Centro Directivo
            </div>
            <p className="text-[13px] text-[var(--ja-muted)]">
              Se marcan automáticamente según el Anexo I (2021-2027). Puede ajustar esta selección si procede.
            </p>
            <div className="flex flex-wrap gap-3 pt-0.5">
              {(['FEDER', 'FSE+'] as FundType[]).map((fund) => {
                const active = response.respondent.selectedFunds.includes(fund);
                return (
                  <button
                    key={fund}
                    type="button"
                    onClick={() => toggleFund(fund)}
                    className={`inline-flex items-center gap-2.5 rounded-[6px] border px-4 py-2 text-sm font-semibold transition ${
                      active
                        ? 'border-[var(--ja-green-700)] bg-[var(--ja-green-50)] text-[var(--ja-green-900)]'
                        : 'border-[var(--ja-border-input)] bg-white text-[var(--ja-secondary)] hover:border-[var(--ja-border-strong)]'
                    }`}
                  >
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center rounded-[4px] border ${
                        active
                          ? 'bg-[var(--ja-green-700)] border-[var(--ja-green-700)] text-white'
                          : 'border-[#9aa8a0] bg-white'
                      }`}
                    >
                      {active && <Check size={11} weight="bold" />}
                    </span>
                    <span>{fund}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Persona responsable */}
          <div className="pt-2 border-t border-[var(--ja-border)] space-y-4">
            <div>
              <h3 className="font-display font-bold text-[15.5px] text-[var(--ja-ink)]">
                Persona responsable de la cumplimentación
              </h3>
              <p className="text-[13px] text-[var(--ja-muted)]">
                Sus datos aparecerán en el documento PDF oficial preparado para firma electrónica.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[14px] font-semibold text-[var(--ja-ink)]">
                  Nombre y apellidos <span className="text-[var(--ja-red-ink)]">*</span>
                </label>
                <input
                  type="text"
                  className="ja-input"
                  style={
                    showValidationErrors && !response.respondent.contactName.trim()
                      ? { borderColor: 'var(--ja-red-ink)' }
                      : undefined
                  }
                  placeholder="Ej. Laura Pérez Gómez"
                  value={response.respondent.contactName}
                  onChange={(e) => onUpdateRespondent({ contactName: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[14px] font-semibold text-[var(--ja-ink)]">
                  Cargo o puesto <span className="text-[var(--ja-red-ink)]">*</span>
                </label>
                <input
                  type="text"
                  className="ja-input"
                  style={
                    showValidationErrors && !response.respondent.contactRole.trim()
                      ? { borderColor: 'var(--ja-red-ink)' }
                      : undefined
                  }
                  placeholder="Ej. Jefatura de Servicio / Dirección General"
                  value={response.respondent.contactRole}
                  onChange={(e) => onUpdateRespondent({ contactRole: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[14px] font-semibold text-[var(--ja-ink)]">
                  Correo electrónico oficial <span className="text-[var(--ja-red-ink)]">*</span>
                </label>
                <input
                  type="email"
                  className="ja-input"
                  style={
                    showValidationErrors && !response.respondent.contactEmail.trim()
                      ? { borderColor: 'var(--ja-red-ink)' }
                      : undefined
                  }
                  placeholder="nombre.apellido@juntadeandalucia.es"
                  value={response.respondent.contactEmail}
                  onChange={(e) => onUpdateRespondent({ contactEmail: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[14px] font-semibold text-[var(--ja-ink)]">
                  Teléfono <span className="text-xs font-normal text-[var(--ja-muted)]">(opcional)</span>
                </label>
                <input
                  type="tel"
                  className="ja-input tabular-nums"
                  placeholder="955 000 000"
                  value={response.respondent.contactPhone || ''}
                  onChange={(e) => onUpdateRespondent({ contactPhone: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Preguntas adicionales configuradas en Admin */}
          {block1Fields.length > 0 && (
            <div className="pt-4 border-t border-[var(--ja-border)] space-y-5">
              {block1Fields.map((field) => (
                <DynamicFieldRenderer
                  key={field.id}
                  field={field}
                  value={response.block1Answers[field.id]}
                  onChange={(val) => onUpdateBlock1Answer(field.id, val)}
                  showError={showValidationErrors && isFieldMissing(field, response.block1Answers[field.id])}
                />
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-[var(--ja-border)] flex items-center justify-between gap-4">
            <span className="text-[13px] text-[var(--ja-muted)]">
              Los datos se guardan automáticamente mientras escribe.
            </span>
            <button type="button" onClick={onNext} className="ja-btn-primary shrink-0">
              Continuar al paso 2
              <ArrowRight size={17} weight="bold" />
            </button>
          </div>
        </section>

        {/* Columna lateral de referencia: Qué va a rellenar + Contexto PCNR + Hitos + Enlaces */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-[132px]">
          {/* Guía ultra-clara de los 4 pasos */}
          <div className="ja-panel p-5 space-y-3">
            <h2 className="font-display font-bold text-[15px] text-[var(--ja-ink)] flex items-center gap-2">
              <Info size={18} className="text-[var(--ja-green-700)] shrink-0" />
              Qué tendrá que completar
            </h2>
            <ol className="space-y-2.5 text-[13.5px] text-[var(--ja-secondary)]">
              <li className="flex gap-2.5">
                <span className="font-bold text-[var(--ja-green-700)] tabular-nums shrink-0">1.</span>
                <span><strong className="text-[var(--ja-ink)]">Identificación:</strong> órgano gestor y persona responsable (este paso).</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[var(--ja-green-700)] tabular-nums shrink-0">2.</span>
                <span><strong className="text-[var(--ja-ink)]">Alineación estratégica:</strong> vincular sus Objetivos Específicos con planes europeos, nacionales y andaluces.</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[var(--ja-green-700)] tabular-nums shrink-0">3.</span>
                <span><strong className="text-[var(--ja-ink)]">Actuaciones 2028-2034:</strong> indicar qué mantener, modificar, eliminar o proponer nuevo.</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[var(--ja-green-700)] tabular-nums shrink-0">4.</span>
                <span><strong className="text-[var(--ja-ink)]">Resumen y firma:</strong> descargar el PDF para Autofirma y el Excel.</span>
              </li>
            </ol>
          </div>

          {/* Aviso provisional */}
          <div className="rounded-[10px] p-4 ja-badge-amber space-y-1.5">
            <div className="flex items-center gap-1.5 text-[13px] font-bold">
              <WarningCircle size={16} weight="fill" />
              Carácter provisional
            </div>
            <p className="text-[12.5px] leading-relaxed">
              {config.block1.provisionalNotice}
            </p>
          </div>

          {/* Marco PCNR resumido + calendario + enlaces */}
          <div className="ja-panel p-5 space-y-4">
            <div className="space-y-1.5">
              <h3 className="font-display font-bold text-[14px] text-[var(--ja-ink)]">
                Marco 2028-2034 (PCNR)
              </h3>
              <p className="text-[13px] text-[var(--ja-secondary)] leading-relaxed">
                {config.block1.pcnrSummary}
              </p>
            </div>

            {config.block1.milestones.length > 0 && (
              <div className="pt-3 border-t border-[var(--ja-border)] space-y-2">
                <h3 className="font-display font-bold text-[13px] text-[var(--ja-ink)]">
                  Fechas clave
                </h3>
                <ul className="space-y-2 text-[12.5px]">
                  {config.block1.milestones.map((m) => (
                    <li key={m.id} className="flex items-baseline justify-between gap-2">
                      <span className="text-[var(--ja-secondary)]">{m.title}</span>
                      <span className="font-semibold text-[var(--ja-green-900)] whitespace-nowrap tabular-nums">
                        {m.dateLabel.replace(' de ', ' ').replace(' de 2027', ' 2027')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {config.block1.referenceLinks.length > 0 && (
              <div className="pt-3 border-t border-[var(--ja-border)] space-y-2">
                <h3 className="font-display font-bold text-[13px] text-[var(--ja-ink)]">
                  Documentación de referencia
                </h3>
                <ul className="space-y-1.5">
                  {config.block1.referenceLinks.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-start justify-between gap-2 text-[12.5px] font-semibold text-[var(--ja-green-700)] hover:text-[var(--ja-green-900)] hover:underline"
                      >
                        <span className="leading-snug">{link.title}</span>
                        <ArrowSquareOut size={14} className="shrink-0 mt-0.5" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
