# Consulta Fondos Europeos 2028-2034 (Junta de Andalucía · DGFE)
*Guía de despliegue y alojamiento en Microsoft 365 / Azure*

## Acceso al entorno de revisión actual

Actualmente la aplicación está publicada en un entorno temporal de pruebas en Vercel para revisión interna:

- **Consulta:** `https://junta-fondos-2028.vercel.app/`
- **Panel de administración (`/admin`):** `https://junta-fondos-2028.vercel.app/admin`
- **Privacidad:** no indexable por buscadores (`noindex` y `robots.txt`) y protegido por contraseña. La clave de acceso se facilita en el correo aparte y no se incluye en este documento ni en el código.
- **Acceso desde PwC:** si la red corporativa de PwC bloquea el acceso al enlace, basta con conectarse desde el wifi personal del móvil o desde el wifi de casa.

---

## Dónde alojar las respuestas en Microsoft 365 / Azure

Las personas que responden pertenecen a las Consejerías de la Junta de Andalucía y no tienen cuenta corporativa de PwC. Por ese motivo, el navegador del usuario externo nunca escribe directamente en SharePoint: siempre lo hace el servidor de la aplicación con credenciales privadas.

| Opción | Dónde se guardan los datos | Ventaja principal | Requisito para IT |
| :--- | :--- | :--- | :--- |
| **Opción A (Recomendada)** | **Azure Blob Storage privado** (Spain Central / Madrid), con exportación Excel desde `/admin` o volcado opcional a SharePoint / Teams. | La más rápida de activar, segura y adecuada para gestionar borradores y PDFs firmados. Requiere un cambio técnico mínimo. | Azure App Service (Node 24) + Storage Account privado con Managed Identity. |
| **Opción B (SharePoint Online)** | Biblioteca de documentos de **SharePoint** (archivos JSON y PDFs firmados) y lista opcional con resumen de envíos vía Microsoft Graph. | Todos los archivos quedan dentro del sitio SharePoint o equipo de Teams del proyecto, listos para filtrar o conectar con Power BI. | Azure App Service (Node 24) + App Registration en Microsoft Entra ID con permiso `Sites.Selected`. |
| **Opción C (Complementaria)** | **Power Automate** para enviar avisos a Teams o crear filas en una lista de SharePoint tras cada envío. | Facilita el seguimiento operativo para negocio. Se recomienda combinarla con la Opción A o B como almacén principal. | Un flujo HTTP en Power Automate conectado al envío de respuestas. |

---

## Cómo publicarlo desde el entorno de PwC

- **Repositorio interno:** subir una copia limpia del proyecto (sin datos locales ni contraseñas) a Azure DevOps Repos o GitHub Enterprise corporativo.
- **Despliegue automático (CI/CD):** configurar un Azure Pipeline o GitHub Action para compilar (`npm ci && npm run build`) y publicar en Azure App Service (Linux, Node 24). Así no hace falta desplegar desde portátiles ni pelearse con proxies o permisos locales.
- **Desarrollo local opcional:** si alguien técnico necesita ajustar código, solo requiere Node.js LTS (22 o 24) y Git. `npm run dev` funciona sin nube (con `NODE_EXTRA_CA_CERTS` si aplica proxy SSL corporativo).
- **Adaptación técnica mínima:** añadir un archivo de arranque `server.mjs` (~50 líneas) para servir `dist/` y los endpoints en `/api/*`, e implementar el almacenamiento elegido en `api/_lib/storage.ts` (6 funciones). De forma opcional, `/admin` puede protegerse con SSO de Microsoft Entra ID.

---

## Qué solicitar a IT / Cloud de PwC

| # | Recurso | Detalle |
| :--- | :--- | :--- |
| 1 | Hosting web | 1 Azure App Service (Linux, Node 24) en Spain Central (o West Europe) con HTTPS público para las Consejerías. |
| 2 | Almacenamiento | 1 Azure Storage Account privado (Opción A) o 1 sitio SharePoint + App Registration con permiso `Sites.Selected` (Opción B). |
| 3 | Repositorio y CI/CD | Proyecto en Azure DevOps Repos o GitHub Enterprise con pipeline de despliegue automático al App Service. |
| 4 | Variables de servidor | Configurar fuera del código: `ADMIN_MASTER_KEY`, `SESSION_SECRET` y la conexión del almacén elegido. |
