# Backend clínica veterinaria

Node.js + Express 5 + Prisma ORM (PostgreSQL/Neon), Zod, bcrypt, JWT, helmet, cors, morgan y dotenv.

Rama `crud-basico`: solo login y el CRUD básico de cada módulo.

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

## Endpoints (prefijo `/api`)

Todos piden `Authorization: Bearer <token>` excepto `/health` y `/auth/login`.

| Ruta | Métodos |
|---|---|
| `/health` | GET |
| `/auth/login`, `/auth/me` | POST, GET |
| `/users`, `/users/:id` | GET, POST, PATCH, DELETE (master/admin) |
| `/roles` | GET (master/admin) |
| `/veterinarians` | GET |
| `/owners`, `/owners/:id` | GET, POST, PATCH, DELETE |
| `/pets`, `/pets/:id` | GET, POST, PATCH, DELETE |
| `/appointments`, `/appointments/:id` | GET, POST, PATCH, DELETE |
| `/medical-records`, `/medical-records/:id` | GET, POST, PATCH, DELETE |
| `/products-services`, `/products-services/:id` | GET, POST, PATCH, DELETE |
| `/invoices`, `/invoices/:id` | GET, POST, PATCH, DELETE |

## Cómo se conectan los módulos

- Un **owner** (dueño) tiene muchas **pets** (mascotas).
- Una **appointment** (cita) une una mascota con un **veterinarian**.
- Un **medical-record** (expediente) pertenece a una cita (uno por cita).
- Una **invoice** (factura) pertenece a un dueño y lleva varios **products-services**.
- Un **user** tiene un **role**; los veterinarios son usuarios.
