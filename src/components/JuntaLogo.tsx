import React from 'react';

interface JuntaLogoProps {
  subtitle?: string;
}

/** Logotipo institucional limpio alineado con la imagen oficial de la Junta de Andalucía */
export const JuntaLogo: React.FC<JuntaLogoProps> = ({ subtitle }) => {
  return (
    <div className="flex items-center gap-3 select-none min-w-0">
      <div className="shrink-0 flex items-center justify-center w-9 h-9" aria-hidden="true">
        <svg viewBox="0 0 36 36" className="w-9 h-9" fill="none">
          <path d="M18 3L5 31H11.6L18 16.4L24.4 31H31L18 3Z" fill="#006837" />
          <path d="M13 24.5H23V28.2H13V24.5Z" fill="#006837" />
        </svg>
      </div>
      <div className="min-w-0 leading-tight border-l border-[var(--ja-border)] pl-3">
        <div className="font-display font-bold text-[15px] text-[var(--ja-ink)] tracking-[-0.01em] whitespace-nowrap">
          Junta de Andalucía
        </div>
        <div className="text-[12.5px] text-[var(--ja-secondary)] truncate max-w-[280px]">
          {subtitle || 'Dirección General de Fondos Europeos'}
        </div>
      </div>
    </div>
  );
};
