import React from 'react';

interface JuntaLogoProps {
  inverted?: boolean;
  subtitle?: string;
}

export const JuntaLogo: React.FC<JuntaLogoProps> = ({ inverted = false, subtitle }) => {
  const primary = inverted ? '#FFFFFF' : '#006837';
  const accent = inverted ? '#C3DFC8' : '#3D8E33';
  const textMain = inverted ? '#FFFFFF' : '#152019';
  const textSub = inverted ? '#D8E2DB' : '#4E5E54';

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className="flex items-center justify-center rounded-lg shrink-0"
        style={{
          width: 40,
          height: 40,
          backgroundColor: inverted ? 'rgba(255,255,255,0.12)' : '#E6F2E8',
          border: `1px solid ${inverted ? 'rgba(255,255,255,0.22)' : '#C3DFC8'}`,
        }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none">
          <path d="M18 4L6 30H12.2L18 16.5L23.8 30H30L18 4Z" fill={primary} />
          <path d="M13.8 25.5L18 16.5L22.2 25.5H13.8Z" fill={accent} fillOpacity="0.28" />
          <rect x="13.5" y="25.2" width="9" height="3.2" rx="1" fill={primary} />
        </svg>
      </div>
      <div className="min-w-0 leading-tight">
        <div
          className="font-display font-bold tracking-tight text-sm sm:text-base truncate"
          style={{ color: textMain }}
        >
          Junta de Andalucía
        </div>
        <div className="text-xs font-medium truncate" style={{ color: textSub }}>
          {subtitle || 'Dirección General de Fondos Europeos (DGFE)'}
        </div>
      </div>
    </div>
  );
};
