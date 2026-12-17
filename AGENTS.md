# Reglas del Proyecto — Consulta Fondos Europeos 2028-2034 (Junta de Andalucía · DGFE)

Proyecto **independiente** de **Misión Andalucía (`mision-tech`)**, desarrollado con la misma filosofía modular para facilitar la colaboración en paralelo entre **Jose (`@josegaben`)**, **Jaime (`@Jaimeberasategui`)** y personal técnico de la **Dirección General de Fondos Europeos (DGFE)**.

---

## 1. Arquitectura Modular y Reparto de Carpetas

```text
├── api/                          <-- Serverless Functions (Vercel + @vercel/blob privado en UE)
├── src/
│   ├── types/schema.ts           <-- Contrato de datos compartido (FormConfig, ConsultationResponse, Anexos)
│   ├── data/                     <-- Seed fiel al documento oficial (Anexo I, Anexo II, Bloque 1, Estrategias)
│   ├── features/
│   │   ├── consultation/         <-- Interfaz pública de consulta para Consejerías (4 Bloques estilo Typeform)
│   │   └── admin/                <-- Estudio No-Code de administración (editor visual, catálogos, Dataset, análisis)
│   ├── utils/                    <-- Exportación PDF oficial para firma electrónica y Excel (.xlsx)
│   └── styles/                   <-- Tokens institucionales Junta de Andalucía (tokens.css)
└── viteLocalApi.ts               <-- Espejo local de /api/* en .local-data/ cuando no hay BLOB_READ_WRITE_TOKEN
```

### Reglas de convivencia en Git
1. Mantener `src/types/schema.ts` retrocompatible al añadir campos (usar propiedades opcionales con fallback en `defaultConfig.ts`).
2. Nunca guardar contraseñas reales ni tokens en código, commits o capturas.
3. Antes de modificar la estructura oficial de Anexo I o Anexo II en el seed (`src/data/`), verificar que las Consejerías, Centros Directivos y tablas FEDER/FSE+ coinciden exactamente con el documento descriptivo de la DGFE.

---

## 2. Identidad Visual Oficial

- **Verde Institucional Junta de Andalucía**: `#006837` (`--ja-green-700`) / `#00522B` (`--ja-green-900`)
- **Bandas de bloque y resaltado**: `#E6F2E8` (`--ja-green-100`) y `#F3F8F4` (`--ja-green-50`)
- **Avisos de provisionalidad / *En revisión***: `#FDF3D7` (`--ja-amber-100`) / `#9A6700` (`--ja-amber-700`)
- **Tipografías**: `Montserrat` (titulares), `Source Sans 3` (cuerpo y formularios), `JetBrains Mono` (códigos de trazabilidad, hashes y referencias).

---

## 3. Operación y Despliegue

- **Desarrollo local**: `npm run dev` (arranca con `/api/*` simulado sobre `.local-data/`).
- **Build de verificación**: `npm run build` (`tsc -b && vite build`).
- **Producción**: Vercel + Vercel Blob privado en región UE (`cdg1`).
