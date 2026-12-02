# Backend clínica veterinaria

Node.js + Express 5 + Prisma ORM (PostgreSQL/Neon), Zod, bcrypt, JWT, SSE, helmet, cors, morgan y dotenv.

## Cómo ejecutar

```bash
npm install        # también ejecuta "prisma generate"
cp .env.example .env   # solo si no tienes .env
npm run dev        # desarrollo (reinicia al guardar)
npm start          # producción
```

Si cambias tablas en la base de datos: `npm run prisma:pull` y luego `npm run prisma:generate`.

## Estructura

- `prisma/schema.prisma`: modelos generados desde la base de datos.
- `src/server.js`: arranca el servidor. `src/app.js`: middlewares y rutas.
- `src/config`: variables de entorno validadas y cliente de Prisma.
- `src/routes`, `src/controllers`, `src/validators`, `src/middlewares`.
- `src/sse/events.js`: eventos en tiempo real.

## Endpoints (prefijo `/api`)

Todos piden `Authorization: Bearer <token>` excepto `/health` y `/auth/login`.

| Ruta | Métodos |
|---|---|
| `/health` | GET |
| `/auth/login`, `/auth/me`, `/auth/register` | POST, GET, POST (master/admin) |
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
