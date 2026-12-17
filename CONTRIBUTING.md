# Guía de Colaboración — Consulta Fondos Europeos 2028-2034

## Trabajo en paralelo en GitHub

1. Antes de empezar, sincroniza `main`:
   ```bash
   git pull origin main
   ```
2. Crea ramas descriptivas por módulo:
   - `feat/consulta-*` para mejoras en la interfaz de Consejerías (`src/features/consultation/`).
   - `feat/admin-*` para mejoras en el Estudio Admin (`src/features/admin/`).
   - `feat/export-*` para mejoras en PDF / Excel (`src/utils/`).
   - `feat/api-*` para endpoints (`api/`).
3. Ejecuta siempre `npm run build` antes de hacer push.

## Edición sin código (para Admin / DGFE / Jaime)

No es necesario tocar código ni usar Antigravity para cambiar preguntas, catálogos, hitos o textos:
- Entra en `/admin` (o pulsa **Acceso Admin** en la cabecera).
- Desde **Editor de Formulario** puedes añadir preguntas estilo Typeform, reordenarlas, activar lógica condicional por decisión y publicar una nueva versión en 1 clic (con historial y rollback).
