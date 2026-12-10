# Backend clínica veterinaria

Node.js + Express 5 + Prisma ORM (PostgreSQL/Neon), Redis (caché, rate limit y cierre de sesión), Zod, bcrypt, JWT, SSE, helmet, cors, morgan y dotenv.

## Cómo ejecutar

```bash
npm install        # también ejecuta "prisma generate"
cp .env.example .env   # solo si no tienes .env
docker compose up -d   # levanta Redis en localhost:6379
npm run dev        # desarrollo (reinicia al guardar)
npm start          # producción
```

Redis se configura con `REDIS_URL` en `.env` (por defecto `redis://localhost:6379`). Sin Docker puedes usar un Redis en la nube (por ejemplo Upstash) pegando su URL `rediss://...`. `GET /api/health` indica si Redis está conectado.

Si cambias tablas en la base de datos: `npm run prisma:pull` y luego `npm run prisma:generate`.

## Estructura

- `prisma/schema.prisma`: modelos generados desde la base de datos.
- `src/server.js`: arranca el servidor. `src/app.js`: middlewares y rutas.
- `src/config`: variables de entorno validadas y clientes de Prisma, Redis y correo.
- `src/routes`, `src/controllers`, `src/validators`, `src/middlewares`.
- `src/utils`: caché en Redis, tokens revocados, correo y helpers.
- `src/sse/events.js`: eventos en tiempo real.

## Endpoints (prefijo `/api`)

Todos piden `Authorization: Bearer <token>` excepto `/health`, `/auth/login` y `/auth/forgot-password`.

| Ruta | Métodos |
|---|---|
| `/health` | GET |
| `/auth/login`, `/auth/forgot-password`, `/auth/logout` | POST |
| `/auth/me` | GET (ver perfil), PATCH (editar perfil) |
| `/auth/me/password` | PATCH (cambiar contraseña) |
| `/auth/register` | POST (master/admin) |
| `/users`, `/users/:id` | GET, POST, PATCH (master/admin) |
| `/roles` | GET (master/admin) |
| `/veterinarians` | GET |
| `/owners`, `/owners/:id` | GET, POST, PATCH, DELETE |
| `/pets`, `/pets/:id` | GET, POST, PATCH, DELETE |
| `/appointments`, `/appointments/:id`, `/appointments/:id/status` | GET, POST, PATCH, DELETE |
| `/medical-records`, `/medical-records/:id` | GET, POST, PATCH, DELETE |
| `/products-services`, `/products-services/:id` | GET, POST, PATCH, DELETE |
| `/invoices`, `/invoices/:id`, `/invoices/:id/status` | GET, POST, PATCH |
| `/reports/top-services`, `/reports/income`, `/reports/pending-vaccinations` | GET |
| `/events` | GET (SSE) |

## SSE

```js
const source = new EventSource(`http://localhost:3000/api/events?token=${token}`);
source.addEventListener('appointment.created', (e) => console.log(JSON.parse(e.data)));
```

Eventos: `appointment.created`, `appointment.updated`, `appointment.deleted`, `invoice.created`, `invoice.updated` (las facturas solo llegan a master, admin y receptionist).

## Redis

- **Rate limit** (`src/middlewares/rate-limit.middleware.js`): 100 peticiones por minuto por IP en toda la API, 5 intentos fallidos de login cada 15 minutos y 3 recuperaciones de contraseña por hora. Al superar el límite responde `429`.
- **Caché** (`src/middlewares/cache.middleware.js`): `/roles` (1 hora), `/veterinarians` y `/products-services` (5 minutos), `/reports/*` (1 minuto). La cabecera `X-Cache` indica `HIT` o `MISS`. La caché se borra cuando se crea, edita o elimina un dato relacionado.
- **Cierre de sesión** (`src/utils/token-blacklist.js`): `/auth/logout` guarda el token en Redis hasta que expira y deja de ser aceptado.

Si Redis no está disponible la API sigue respondiendo, sin caché ni límites.
