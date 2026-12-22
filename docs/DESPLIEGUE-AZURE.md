# Despliegue en Azure App Service

## Recursos
| Recurso | Configuración |
|---|---|
| App Service | Linux, Node 24 LTS, plan B1, Always On, solo HTTPS |
| Storage Account | Sin acceso anónimo ni clave de cuenta; contenedor privado `consulta-2028`; versionado y borrado recuperable |
| Permisos | Identidad administrada del App Service con `Storage Blob Data Contributor` sobre el contenedor |

## Variables del App Service
| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `SITE_ACCESS_PASSWORD` | Clave para las Consejerías |
| `ADMIN_MASTER_KEY` | Clave larga de administración |
| `SESSION_SECRET` | Texto aleatorio largo |
| `AZURE_STORAGE_ACCOUNT` | Nombre de la cuenta de almacenamiento |
| `AZURE_STORAGE_CONTAINER` | `consulta-2028` (opcional) |

Con `NODE_ENV=production` la aplicación no arranca si falta alguna de las obligatorias.

## Compilar y subir
```powershell
npm ci
npm run build:azure
tar -a -c -f app.zip -C azure-dist .
az webapp config set -g <grupo> -n <app> --startup-file "node server.mjs"
az webapp deploy -g <grupo> -n <app> --src-path app.zip --type zip
```

`azure-dist/` lleva el servidor empaquetado; no hace falta subir `node_modules`.

## Si se sigue usando Vercel
Vercel también cuenta como producción: necesita `SITE_ACCESS_PASSWORD`, `ADMIN_MASTER_KEY` y `SESSION_SECRET`.

## Desarrollo local
`npm run dev`. Sin variables definidas, la clave de administración es `solo-desarrollo-local`.

## Pendiente
- Limitar los intentos de acceso fallidos.
- La clave de acceso es común a todas las Consejerías.
