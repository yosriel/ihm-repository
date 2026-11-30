# Falabella

Aplicación web de catálogo y preparación de compra con React, TypeScript y Vite, conectada a una API Spring Boot. El catálogo de demostración ofrece seis freidoras, una cafetera, una licuadora y un hervidor. Los recorridos cubren búsqueda, filtros, fichas, carrito con varios productos, entrega y confirmación simulada.

La interfaz utiliza lenguaje de tienda. El cierre sigue siendo una simulación del backend: no procesa pagos, pedidos comerciales ni reservas de inventario.

## Levantar todo con Docker

Con Docker Desktop abierto, desde la raíz del repositorio:

```powershell
docker compose up --build -d --wait
```

Abre [http://localhost:5173](http://localhost:5173). El comando construye frontend y backend, inicia MySQL y aplica las migraciones con los productos de demostración. La primera construcción necesita Internet. No requiere instalar Node, Java ni MySQL en el equipo.

Para detenerlo: `docker compose stop`. Para levantarlo nuevamente: `docker compose up -d --wait`. Los datos se conservan en un volumen. `docker compose ps` muestra el estado y `docker compose logs --tail=100` permite revisar problemas de arranque.

Esta configuración utiliza credenciales locales de demostración y publica únicamente la aplicación web. La configuración de desarrollo con MySQL independiente sigue disponible en `back/compose.yaml`.

## Estado de esta rama

`feature/apf3-frontend` incorpora el frontend funcional sobre el backend de `feature-backend.structure`. El catálogo, los formularios y la confirmación consumen la API existente. También conserva la [especificación previa de interfaz](docs/README_FRONTEND.md), integrada desde `dev` como antecedente de la implementación.

| Área | Implementación |
| --- | --- |
| Búsqueda y selección | Catálogo, filtros combinables y reversibles, ordenamiento, paginación y ficha de producto |
| Colecciones | Favoritos persistidos en el navegador y comparación de hasta tres productos |
| Carrito | Agregado, edición de cantidades, límites, eliminación y estado vacío |
| Entrega | Domicilio o retiro compatible, dirección con alternativa sin número y revisión explícita |
| Cierre | Cotización del servidor, aceptación de condiciones, confirmación y reintentos idempotentes |
| Accesibilidad | Controles nativos, etiquetas, alternativas textuales, foco, teclado y anuncios de estado |
| Adaptación | Distribuciones de escritorio y móvil, con pruebas de reflow |

## Estructura

```text
ihm-repository/
├── front/                 Aplicación React y pruebas de navegador
│   ├── public/images/     Fotografías de productos
│   ├── src/               Pantallas, componentes, estado y cliente HTTP
│   └── tests/             Casos aislados y pruebas con la API real
├── back/                  API Spring Boot, migraciones y pruebas
├── docs/                  Arquitectura, contrato y verificación
└── REQUISITOS.md          Alcance e historial de requisitos
```

## Requisitos

- Node.js compatible con `front/package.json`: `^22.12.0 || >=24.0.0`, con npm.
- JDK 21 para el backend y `JAVA_HOME` configurado.
- MySQL dedicado al proyecto. Puede prepararse con Docker Compose según [la guía del backend](back/README.md).
- Acceso a Internet para la primera instalación de dependencias.

## Ejecutar en desarrollo

Primero prepara la base y define `DB_URL`, `DB_USERNAME` y `DB_PASSWORD` siguiendo [back/README.md](back/README.md). Spring Boot no importa automáticamente el `.env` de Docker Compose.

Terminal 1, desde la raíz, en macOS o Linux:

```bash
cd back
sh ./mvnw spring-boot:run
```

En Windows, desde `back`, utiliza `.\mvnw.cmd spring-boot:run`.

Terminal 2, desde la raíz:

```bash
cd front
npm ci
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173). Vite redirige `/api` a `http://localhost:8080` durante el desarrollo. El puerto 5173 es fijo: si está ocupado, Vite informa el conflicto.

Para cambiar la configuración, copia `front/.env.example` a `front/.env.local`. Consulta [la guía de arranque frontend](front/README.md).

## Verificar

Desde `front`:

```bash
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Las pruebas aisladas simulan las respuestas HTTP y no necesitan MySQL. Las pruebas de integración requieren la API y una base de desarrollo disponibles:

```bash
IHM_LIVE_API=1 npm run test:integration
```

En PowerShell, define primero `$env:IHM_LIVE_API = '1'` y ejecuta `npm run test:integration`.

Desde `back`, `sh ./mvnw verify` ejecuta la suite rápida existente. Las pruebas MySQL adicionales tienen sus propias instrucciones en [back/README.md](back/README.md).

## Documentación

| Documento | Contenido |
| --- | --- |
| [Entrega final de IHC](docs/entrega-final/README.md) | Informe, diapositivas, evidencia y guion de demostración |
| [Verificación de la rúbrica final](docs/RUBRICA_FINAL.md) | Responsividad, realidad aumentada, tecnologías integradas y sustento |
| [Frontend](front/README.md) | Instalación, variables, comandos y solución de problemas |
| [Especificación previa](docs/README_FRONTEND.md) | Guías originales de diseño y planificación |
| [Arquitectura frontend](docs/FRONTEND.md) | Rutas, componentes, estado, API y decisiones de accesibilidad |
| [Verificación frontend](docs/VERIFICACION_FRONTEND.md) | Pruebas ejecutadas, revisión WAVE y pendientes |
| [Contrato de API](docs/API.md) | Operaciones, datos, errores y reglas de finalización |
| [Base de datos](docs/BASE_DATOS.md) | Tablas, relaciones y migraciones |
| [Verificación backend](docs/VERIFICACION.md) | Registro histórico de la entrega del backend |
| [Fuentes de imágenes](docs/FUENTES_IMAGENES.md) | Procedencia de las fotografías referenciales |
| [Requisitos](REQUISITOS.md) | Relación con los procesos anteriores y alcance vigente |

## Alcance de publicación

`npm run build` genera `front/dist`. El despliegue necesita servir las rutas de la SPA con fallback a `index.html` y dirigir `/api` al backend, o configurar una URL pública de API con su CORS correspondiente. El proxy de Vite solo funciona durante el desarrollo.

El arranque local completo está disponible con Docker Compose. El flujo de CI, NVDA y las sesiones con grupos de usuarios siguen pendientes; los resultados automatizados no constituyen una certificación WCAG.

## Vercel y Neon

La [demo pública](https://ihm-repository.vercel.app/) incluye el catálogo de nueve productos y la confirmación simulada.

`vercel.json` publica el frontend Vite y el contenedor Spring Boot como servicios de un proyecto. Las páginas del catálogo y las peticiones a `/api` usan el mismo dominio HTTPS. Spring Boot conserva el JDK 21 de `back/Dockerfile`. Para el despliegue, Neon aporta PostgreSQL. El entorno de Docker Compose usa MySQL 8.4.

Vincula la raíz del repositorio a un proyecto Vercel y conecta una base Neon desde Marketplace. Habilita las variables de conexión en Production y Preview. Configura `SPRING_PROFILES_ACTIVE=neon` y `PORT=8080` en ambos entornos. Los datos de conexión `PGHOST`, `PGHOST_UNPOOLED`, `PGDATABASE`, `PGUSER` y `PGPASSWORD` se toman de la integración y los consume el servidor. Usa un origen exacto en `FRONTEND_ORIGINS` solo si hace falta un cliente web en otro dominio.

```bash
vercel link --project ihm-repository
vercel deploy --prod --skip-domain
vercel curl /api/health --deployment <url-del-despliegue>
vercel promote <url-del-despliegue>
```

Después de publicar, verifica en el dominio la apertura directa de una ficha y la simulación con dos productos. En el proyecto se aplica una regla de firewall de 20 solicitudes por minuto por IP para `POST /api/checkout/simulate`. [Servicios en Vercel](https://vercel.com/docs/services) · [Integración Neon](https://neon.com/docs/guides/vercel-managed-integration).

Desde `front` se puede repetir la verificación de navegador con `IHM_LIVE_API=1 IHM_TEST_BASE_URL=https://ihm-repository.vercel.app npx playwright test integration.spec.ts`. Las confirmaciones generadas son académicas.
