import React, { useMemo } from 'react';
import {
  ArrowRight,
  ArrowSquareOut,
  CalendarBlank,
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
import {
  getActiveFieldsForBlock,
  getDeadlineLabel,
  getDefaultFundsForConsejeria,
  isFieldMissing,
} from '../../utils/helpers';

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

  const block1Fields = useMemo(() => getActiveFieldsForBlock(config, 'block1'), [config]);
  const deadlineLabel = getDeadlineLabel(config);

  const handleSelectConsejeria = (consejeriaId: string) => {
    const found = activeConsejerias.find((c) => c.id === consejeriaId);
    const defaultFunds = consejeriaId
      ? getDefaultFundsForConsejeria(config, consejeriaId)
      : (['FEDER'] as FundType[]);
    onUpdateRespondent({
      consejeriaId,
      consejeriaName: found?.name || '',
      selectedFunds: defaultFunds,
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
      {/* Encabezado directo */}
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
            Identifique su Consejería y la persona de contacto que cumplimenta el formulario. En los
            siguientes pasos formulará los retos 2028-2034 vinculados a instrumentos andaluces y las
            propuestas de actuación.
          </p>
        </div>
      </div>

      {/* Layout Form-First: 8 cols cuerpo principal (formulario + enlaces) + 4 cols lateral */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Formulario de identificación */}
          <section className="ja-panel p-6 sm:p-7 space-y-6">
            <div className="border-b border-[var(--ja-border)] pb-4 space-y-1.5">
              <h2 className="font-display font-bold text-lg text-[var(--ja-ink)]">
                1. Identificación de la Consejería
              </h2>
              <p className="text-[13px] text-[var(--ja-secondary)] bg-[var(--ja-surface-alt)] border-l-2 border-[var(--ja-green-200)] px-3 py-1.5 rounded-r-[4px]">
                Los campos marcados con{' '}
                <span className="text-[var(--ja-red-ink)] font-semibold">*</span> son obligatorios
                para avanzar al paso 2.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-[15px] font-bold text-[var(--ja-ink)]">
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

            {/* Fondos aplicables */}
            <div className="rounded-[8px] border border-[var(--ja-border)] bg-[var(--ja-surface-alt)] p-4 space-y-3">
              <div className="space-y-1.5">
                <div className="text-[14.5px] font-bold text-[var(--ja-ink)]">
                  Programas que gestiona la Consejería
                </div>
                <p className="text-[13px] text-[var(--ja-secondary)]">
                  Se marcan por defecto los programas gestionados en 2021-2027. Puede ajustar esta
                  selección si procede.
                </p>
              </div>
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

            {/* Persona de contacto (puede diferir de quien firma) */}
            <div className="pt-4 border-t border-[var(--ja-border)] space-y-4">
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-[16px] text-[var(--ja-ink)]">
                  Persona de contacto que cumplimenta la consulta
                </h3>
                <p className="text-[13px] text-[var(--ja-secondary)] bg-[var(--ja-surface-alt)] border-l-2 border-[var(--ja-green-200)] px-3 py-1.5 rounded-r-[4px]">
                  Indique los datos de quien rellena el formulario para seguimiento y consultas
                  técnicas. Puede ser distinta de la persona titular de la Viceconsejería que
                  firmará el documento PDF final.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[14px] font-bold text-[var(--ja-ink)]">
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
                  <label className="block text-[14px] font-bold text-[var(--ja-ink)]">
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
                    placeholder="Ej. Jefatura de Servicio / Secretaría General"
                    value={response.respondent.contactRole}
                    onChange={(e) => onUpdateRespondent({ contactRole: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[14px] font-bold text-[var(--ja-ink)]">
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
                  <label className="block text-[14px] font-bold text-[var(--ja-ink)]">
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

          {/* Enlaces de referencia en el cuerpo de la página, separados de las preguntas */}
          {config.block1.referenceLinks.length > 0 && (
            <section className="ja-panel p-5 sm:p-6 bg-[#fbfcfb] space-y-3.5">
              <div className="space-y-0.5">
                <h2 className="font-display font-bold text-[15px] text-[var(--ja-ink)]">
                  Documentación de referencia (marco 2028-2034)
                </h2>
                <p className="text-[13px] text-[var(--ja-muted)]">
                  Enlaces informativos de apoyo para consultar las propuestas reglamentarias y
                  documentación vigente.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {config.block1.referenceLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-[8px] border border-[var(--ja-border)] bg-white hover:border-[var(--ja-green-700)] p-3.5 transition flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-start justify-between gap-2 text-[13.5px] font-bold text-[var(--ja-green-900)] group-hover:underline">
                      <span className="leading-snug">{link.title}</span>
                      <ArrowSquareOut size={15} className="shrink-0 mt-0.5 text-[var(--ja-green-700)]" />
                    </div>
                    {link.description && (
                      <p className="text-[12.5px] text-[var(--ja-muted)] leading-snug">
                        {link.description}
                      </p>
                    )}
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Columna lateral: Fecha límite + Guía 4 pasos + Aviso provisional + PCNR */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-[132px]">
          {/* Fecha límite única (sin hitos internos ni cierre automático) */}
          <div className="rounded-[10px] border border-[var(--ja-green-200)] bg-[var(--ja-green-50)] p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-[8px] bg-[var(--ja-green-700)] text-white flex items-center justify-center shrink-0">
              <CalendarBlank size={18} weight="bold" />
            </div>
            <div>
              <div className="text-[12px] font-semibold text-[var(--ja-green-900)]">
                Fecha límite
              </div>
              <div className="font-display font-bold text-[15px] text-[var(--ja-ink)]">
                Fecha límite: {deadlineLabel}
              </div>
            </div>
          </div>

          {/* Guía clara de los 4 pasos */}
          <div className="ja-panel p-5 space-y-3">
            <h2 className="font-display font-bold text-[15px] text-[var(--ja-ink)] flex items-center gap-2">
              <Info size={18} className="text-[var(--ja-green-700)] shrink-0" />
              Qué tendrá que completar
            </h2>
            <ol className="space-y-2.5 text-[13.5px] text-[var(--ja-secondary)]">
              <li className="flex gap-2.5">
                <span className="font-bold text-[var(--ja-green-700)] tabular-nums shrink-0">1.</span>
                <span>
                  <strong className="text-[var(--ja-ink)]">Identificación:</strong> Consejería y
                  persona de contacto (este paso).
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[var(--ja-green-700)] tabular-nums shrink-0">2.</span>
                <span>
                  <strong className="text-[var(--ja-ink)]">Alineación y retos:</strong> retos
                  2028-2034 por objetivo (ref. 2021-2027) y los instrumentos andaluces que los
                  recogen.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[var(--ja-green-700)] tabular-nums shrink-0">3.</span>
                <span>
                  <strong className="text-[var(--ja-ink)]">Actuaciones 2028-2034:</strong> indicar
                  qué mantener, modificar, eliminar o proponer nuevo e importe estimado.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[var(--ja-green-700)] tabular-nums shrink-0">4.</span>
                <span>
                  <strong className="text-[var(--ja-ink)]">Resumen y firma:</strong> revisar,
                  confirmar y descargar el PDF oficial para firma de la Viceconsejería.
                </span>
              </li>
            </ol>
          </div>

          {/* Aviso provisional */}
          <div className="rounded-[10px] p-4 ja-badge-amber space-y-1.5">
            <div className="flex items-center gap-1.5 text-[13px] font-bold">
              <WarningCircle size={16} weight="fill" />
              Carácter provisional
            </div>
            <p className="text-[12.5px] leading-relaxed">{config.block1.provisionalNotice}</p>
          </div>

          {/* Marco PCNR resumido */}
          <div className="ja-panel p-5 space-y-1.5">
            <h3 className="font-display font-bold text-[14px] text-[var(--ja-ink)]">
              Marco 2028-2034 (PCNR)
            </h3>
            <p className="text-[13px] text-[var(--ja-secondary)] leading-relaxed">
              {config.block1.pcnrSummary}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
