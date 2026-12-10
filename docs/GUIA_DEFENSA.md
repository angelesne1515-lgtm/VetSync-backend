# Guía de defensa — Backend clínica veterinaria

Esta guía sigue los 8 puntos que pidió el profesor. Para cada uno tienes: **qué decir**, **dónde está en el código**, **cómo demostrarlo** y **preguntas probables**.

---

## 0. Antes de la defensa

1. Levanta Redis: `docker compose up -d` (o pega en `.env` la `REDIS_URL` de un Redis en la nube).
2. Arranca la API: `npm run dev`. En la consola debe salir `Servidor corriendo...` y `Redis conectado`.
3. Abre `GET http://localhost:3000/api/health`: debe decir `"redis": "conectado"`.
4. Ten a mano un usuario `master` o `admin` y uno `receptionist` o `veterinarian` para mostrar la autorización.
5. No hagas más de 5 logins fallidos seguidos antes de la demo: el rate limit te bloquea 15 minutos. Si pasa, borra los contadores con `docker compose exec redis redis-cli flushall`.

**Presentación en una frase:**
"Profe, es una API REST para una clínica veterinaria hecha con Node.js y Express 5. Usa Prisma como ORM sobre PostgreSQL (Neon), JWT para la autenticación, Zod para validar los datos, Redis para caché, rate limit y cierre de sesión, y SSE para avisar en tiempo real de citas y facturas."

---

## 1. Arquitectura

**Qué decir:**
"Profe, la arquitectura es por capas. Cada carpeta tiene una sola responsabilidad y una petición las recorre siempre en el mismo orden."

| Carpeta | Responsabilidad |
|---|---|
| `src/server.js` | Arranca el servidor y lo apaga limpio (cierra Prisma y Redis). |
| `src/app.js` | Configura Express: middlewares globales y registro de rutas. |
| `src/config/` | Conexiones y configuración: `env.js` (variables de entorno validadas), `prisma.js` (base de datos), `redis.js` (Redis), `mailer.js` (correo). |
| `src/routes/` | Define cada endpoint y qué middlewares pasan antes del controlador. |
| `src/middlewares/` | Código que se ejecuta antes del controlador: autenticación y roles, validación, rate limit, caché y manejo de errores. |
| `src/validators/` | Esquemas Zod que describen qué datos acepta cada endpoint. |
| `src/controllers/` | Lógica de cada endpoint: consulta la base con Prisma y arma la respuesta. |
| `src/utils/` | Funciones reutilizables: caché, tokens revocados, correo, generador de contraseñas, formato de fechas, `HttpError`. |
| `src/sse/` | Eventos en tiempo real (Server-Sent Events). |
| `prisma/schema.prisma` | Modelos de la base de datos. |

**Recorrido de una petición** (ejemplo `GET /api/products-services`):

1. `app.js`: `helmet` (cabeceras de seguridad) → `cors` → `morgan` (log) → `express.json` → `globalLimiter` (rate limit).
2. `routes/products-services.routes.js`: `verifyToken` (¿quién eres?) → `requireRole` (¿tienes permiso?) → `validateQuery` (¿datos correctos?) → `cacheResponse` (¿ya está en Redis?).
3. `controllers/products-services.controller.js`: consulta con Prisma y responde JSON.
4. Si algo falla en cualquier paso, llega a `errorHandler` en `middlewares/error.middleware.js`, que devuelve siempre el mismo formato: `{ ok: false, message }`.

**Preguntas probables:**

- **¿Por qué separar rutas y controladores?** La ruta dice *qué pasa antes* (seguridad, validación) y el controlador dice *qué hace* el endpoint. Así se puede cambiar un permiso sin tocar la lógica.
- **¿Qué es un middleware?** Una función `(req, res, next)` que se ejecuta antes del controlador. Puede cortar la petición (responder un error) o llamar a `next()` para continuar.
- **¿Por qué no hay try/catch en los controladores?** Express 5 captura solo los errores de funciones `async` y los manda al `errorHandler`. Los controladores lanzan `throw new HttpError(404, '...')` y el manejador central responde.
- **¿Qué es Prisma?** Un ORM: permite consultar la base con JavaScript (`prisma.users.findUnique(...)`) en lugar de escribir SQL, y evita la inyección SQL. En los reportes se usa `prisma.$queryRaw` con parámetros, que también va protegido.
- **¿Para qué `env.js`?** Valida las variables de entorno con Zod al arrancar. Si falta `DATABASE_URL` o `JWT_SECRET`, el servidor no arranca y dice cuál falta.

---

## 2. Login

**Endpoint:** `POST /api/auth/login` con `{ "email", "password" }`.
**Código:** `routes/auth.routes.js` → `controllers/auth.controller.js` (función `login`).

**Qué decir:**
"Profe, el login hace cinco cosas:
1. `loginLimiter` cuenta los intentos fallidos por IP.
2. Zod valida que venga un email válido y una contraseña.
3. Busca el usuario por email y compara la contraseña con `bcrypt.compare`. En la base no se guarda la contraseña, se guarda su hash.
4. Revisa que el usuario esté `active` y que su rol esté activo.
5. Actualiza `last_login` y firma un JWT con `id`, `email` y `role`, que dura 8 horas."

**Respuesta:** `{ ok, message, token, user }`. El frontend guarda el token y lo manda en cada petición en la cabecera `Authorization: Bearer <token>`.

**Preguntas probables:**

- **¿Qué es un JWT?** Un token firmado con tres partes: cabecera, datos (payload) y firma. El servidor lo firma con `JWT_SECRET`; si alguien cambia los datos, la firma ya no coincide y se rechaza. No se guarda en la base: el servidor solo verifica la firma.
- **¿Qué es bcrypt y por qué no guardar la contraseña?** Es una función de hash de un solo sentido con "sal". Si roban la base, no obtienen las contraseñas. El `10` es el número de rondas: más rondas, más lento de atacar.
- **¿Por qué el mismo mensaje "Credenciales inválidas" si falla el email o la clave?** Para no revelar qué correos existen.
- **¿Diferencia entre 401 y 403?** 401: no estás autenticado (sin token, token malo, credenciales malas). 403: sí sé quién eres, pero no tienes permiso (usuario inactivo o rol sin acceso).

**Cierre de sesión:** `POST /api/auth/logout`. Como un JWT no se puede "borrar", el token se guarda en Redis como revocado hasta que expira (`utils/token-blacklist.js`). `verifyToken` consulta Redis y rechaza ese token con 401.

---

## 3. Recuperación de contraseña

**Endpoint:** `POST /api/auth/forgot-password` con `{ "email" }`. Es público (no pide token).
**Código:** `forgotPassword` en `controllers/auth.controller.js`, `utils/password.js`, `utils/mail.js`, `config/mailer.js`.

**Qué decir:**
"Profe, el flujo es:
1. `forgotPasswordLimiter` permite solo 3 solicitudes por hora por IP.
2. Busca el usuario por email; si no existe responde 404.
3. Genera una contraseña aleatoria de 12 caracteres con `crypto.randomInt`, que es aleatoriedad segura.
4. Guarda el **hash** de esa contraseña en la base.
5. Envía la contraseña por correo con Nodemailer (SMTP).
6. Si el correo falla, restaura la contraseña anterior y responde 502, para no dejar al usuario sin acceso."

**Demostración:** con Ethereal, la consola imprime `Vista previa del correo: https://ethereal.email/message/...`. Abre ese enlace, copia la contraseña y haz login con ella. Después cámbiala con `PATCH /api/auth/me/password`.

**Preguntas probables:**

- **¿Por qué rate limit aquí?** Porque es un endpoint público que cambia contraseñas y envía correos; sin límite, cualquiera podría abusar de él.
- **¿Qué es SMTP / Nodemailer?** SMTP es el protocolo para enviar correos; Nodemailer es la librería que se conecta al servidor SMTP. Ethereal es un servidor de pruebas que no entrega correos reales.
- **¿Qué mejorarías?** Enviar un enlace o código de un solo uso con vencimiento (guardado en Redis con TTL) en vez de la contraseña nueva, y responder lo mismo exista o no el correo.

---

## 4. Perfil de usuario (loggeado)

**Código:** `me`, `updateMe` y `changeMyPassword` en `controllers/auth.controller.js`.

| Endpoint | Qué hace |
|---|---|
| `GET /api/auth/me` | Devuelve los datos del usuario dueño del token (sin la contraseña). |
| `PATCH /api/auth/me` | Edita `first_name`, `last_name` y `phone_number`. |
| `PATCH /api/auth/me/password` | Cambia la contraseña; pide `current_password` y `new_password`. |

**Qué decir:**
"Profe, el perfil no recibe ningún id por la URL. El id sale del token (`req.user.id`), que puso `verifyToken`. Por eso un usuario solo puede ver y editar su propio perfil. Además el esquema Zod solo acepta nombre, apellido y teléfono: aunque alguien mande `roles_id` o `email`, Zod los descarta, así que nadie puede subirse el rol."

**Preguntas probables:**

- **¿Por qué pedir la contraseña actual para cambiarla?** Si alguien encuentra la sesión abierta, no puede cambiar la clave sin conocer la anterior.
- **¿Por qué no se devuelve la contraseña?** Se usa `select` en Prisma para traer solo los campos permitidos.

---

## 5. Autorización de endpoints

**Código:** `middlewares/auth.middleware.js`.

**Qué decir:**
"Profe, hay dos pasos distintos:
- **Autenticación** (`verifyToken`): lee el token de `Authorization: Bearer`, verifica la firma y la expiración con `jwt.verify`, revisa en Redis que no esté revocado y guarda los datos en `req.user`. Si falla: 401.
- **Autorización** (`requireRole('master', 'admin')`): compara `req.user.role` con los roles permitidos de esa ruta. Si no está: 403."

**Roles:** `master`, `admin`, `veterinarian`, `receptionist`.

| Recurso | Quién puede |
|---|---|
| `/users`, `/roles`, `/auth/register` | master, admin |
| `/invoices` | master, admin, receptionist |
| `/medical-records` crear/editar | master, admin, veterinarian |
| `/reports/income` | master, admin |
| `/products-services` crear/editar/eliminar | master, admin |
| `/owners` crear/editar | master, admin, receptionist |
| Eliminar dueños, mascotas, expedientes | master, admin |
| Consultas (GET) de citas, mascotas, dueños, productos | los cuatro roles |

Regla extra en `users.controller.js`: solo un `master` puede crear o modificar a otro `master`, y nadie puede desactivarse a sí mismo.

**Demostración:** con el token de `receptionist` llama a `GET /api/users` → 403. Sin token → 401. Con token de `admin` → 200.

**Preguntas probables:**

- **¿Dónde se guarda el rol?** Dentro del payload del JWT. Como va firmado, el usuario no puede cambiarlo.
- **¿Por qué SSE acepta el token por `?token=`?** `EventSource` del navegador no permite enviar cabeceras; solo esa ruta lo acepta por query.

---

## 6. Endpoints del proyecto

Todos están bajo `/api`, piden token y validan los datos con Zod (`validateBody`, `validateParams`, `validateQuery`). Si los datos están mal responden 400 con la lista de campos y mensajes en español.

| Módulo | Endpoints | Reglas de negocio |
|---|---|---|
| Dueños `/owners` | GET, GET `/:id`, POST, PATCH, DELETE | DNI y correo únicos. No se elimina si tiene datos relacionados. |
| Mascotas `/pets` | GET, GET `/:id`, POST, PATCH, DELETE | El dueño debe existir. No se elimina si tiene citas. |
| Veterinarios `/veterinarians` | GET | Lista con los datos del usuario asociado. |
| Citas `/appointments` | GET, GET `/:id`, POST, PATCH, PATCH `/:id/status`, DELETE | Mascota y veterinario deben existir. Un veterinario no puede tener dos citas el mismo día y hora (409). Estados: `pending`, `in_progress`, `completed`, `cancelled`. Avisa por SSE. |
| Expedientes `/medical-records` | GET, GET `/:id`, POST, PATCH, DELETE | Un solo expediente por cita. |
| Productos y servicios `/products-services` | GET, GET `/:id`, POST, PATCH, DELETE | Los servicios no llevan stock. No se elimina si está en facturas. |
| Facturas `/invoices` | GET, GET `/:id`, POST, PATCH `/:id/status` | Ver abajo. |
| Reportes `/reports` | `/top-services`, `/income`, `/pending-vaccinations` | Servicios más pedidos, ingresos por moneda y estado, vacunas por vencer. |
| Usuarios `/users`, roles `/roles` | GET, POST, PATCH / GET | Solo master y admin. |
| Tiempo real `/events` | GET (SSE) | Eventos `appointment.*` e `invoice.*`. |

**Factura (el endpoint más completo para explicar):**
"Profe, crear una factura se hace dentro de una **transacción** de Prisma (`prisma.$transaction`). Dentro se valida el cliente y la tasa de cambio, se recorre cada ítem, se descuenta el stock de los productos, se calculan subtotales y total en USD, se convierte a VES o COP según la tasa y se guarda la factura con su detalle. Si un paso falla, por ejemplo no hay stock, se deshace todo y no queda nada a medias. El descuento de stock es atómico: solo actualiza si `stock >= cantidad`, así dos ventas al mismo tiempo no dejan el stock en negativo."

**Preguntas probables:**

- **¿Qué es una transacción?** Un grupo de operaciones que se hacen todas o ninguna.
- **¿Qué es SSE?** Una conexión HTTP que queda abierta para que el servidor envíe eventos al navegador. Es de una sola vía (servidor → cliente), más simple que WebSockets.
- **¿Códigos HTTP que usa la API?** 200 OK, 201 creado, 400 datos inválidos, 401 no autenticado, 403 sin permiso, 404 no existe, 409 conflicto (duplicado o relacionado), 429 demasiadas peticiones, 500 error interno.

---

## 7. Redis

**Qué es:** "Profe, Redis es una base de datos en memoria de tipo clave-valor. Como guarda en RAM es muy rápida, y cada clave puede tener un tiempo de vida (TTL) tras el cual se borra sola."

**Conexión:** `src/config/redis.js` crea un único cliente con la librería `ioredis` usando `REDIS_URL` del `.env`.

**Lo uso para tres cosas:**

| Uso | Archivo | Clave en Redis |
|---|---|---|
| Caché de consultas | `middlewares/cache.middleware.js`, `utils/cache.js` | `cache:roles`, `cache:veterinarians`, `cache:products-services`, `cache:reports` |
| Contadores del rate limit | `middlewares/rate-limit.middleware.js` | `rate-limit:global:<ip>`, `rate-limit:login:<ip>`, `rate-limit:forgot-password:<ip>` |
| Tokens revocados (logout) | `utils/token-blacklist.js` | `blacklist:<hash del token>` |

**Cómo funciona la caché:**
"Profe, `cacheResponse('roles', 3600)` es un middleware. Primero busca la respuesta en Redis usando la URL como campo. Si está (**HIT**), responde directo y no toca PostgreSQL. Si no está (**MISS**), deja pasar al controlador y guarda su respuesta en Redis con un TTL. Cuando alguien crea, edita o elimina, `invalidateCache` borra esa caché para no mostrar datos viejos."

| Ruta | TTL | Se borra cuando |
|---|---|---|
| `/roles` | 1 hora | (no hay endpoints que modifiquen roles) |
| `/veterinarians` | 5 minutos | se crea o edita un usuario o un perfil |
| `/products-services` | 5 minutos | se modifica un producto o se crea/actualiza una factura (cambia el stock) |
| `/reports/*` | 1 minuto | cambian facturas, productos o expedientes |

**Demostración:**

1. Llama dos veces a `GET /api/roles` y mira la cabecera `X-Cache`: primero `MISS`, luego `HIT`.
2. `GET /api/products-services` (HIT) → `PATCH /api/products-services/1` → `GET` otra vez: vuelve a `MISS` con el dato nuevo.
3. Muestra las claves: `docker compose exec redis redis-cli keys "*"` y `ttl cache:roles`.
4. Logout: `POST /api/auth/logout` y luego `GET /api/auth/me` con el mismo token → 401.

**Preguntas probables:**

- **¿Por qué cachear esas rutas y no todas?** Son consultas que se leen mucho y cambian poco (roles, catálogo) o son costosas (reportes con JOIN y SUM). Citas y facturas cambian todo el tiempo y deben verse al instante.
- **¿Por qué la caché va después de `verifyToken` y `requireRole`?** Para que la seguridad se evalúe siempre; un dato en caché nunca se entrega a quien no tiene permiso.
- **¿Qué pasa si Redis se cae?** La API sigue funcionando: la caché se salta, el rate limit deja pasar (`passOnStoreError`) y `/api/health` muestra `"redis": "no disponible"`. Lo único que falla es el logout, que responde 503.
- **¿Por qué Redis y no una variable en memoria?** Una variable se pierde al reiniciar y no se comparte si hay varias instancias del servidor. Redis es externo, compartido y maneja el TTL solo.
- **¿Por qué guardar el hash del token y no el token?** Para no tener tokens válidos en texto plano en Redis. El TTL es el tiempo que le queda al token, así Redis se limpia solo.

---

## 8. Rate limit

**Qué es:** "Profe, es limitar cuántas peticiones puede hacer un cliente en una ventana de tiempo. Protege contra fuerza bruta en el login, abuso de endpoints públicos y saturación del servidor."

**Código:** `src/middlewares/rate-limit.middleware.js`, con las librerías `express-rate-limit` y `rate-limit-redis` (guarda los contadores en Redis).

| Limitador | Dónde se aplica | Límite |
|---|---|---|
| `globalLimiter` | Toda la API (`app.use('/api', globalLimiter)` en `app.js`) | 100 peticiones por minuto por IP |
| `loginLimiter` | `POST /auth/login` | 5 intentos **fallidos** cada 15 minutos por IP |
| `forgotPasswordLimiter` | `POST /auth/forgot-password` | 3 solicitudes por hora por IP |

**Cómo funciona:**
"Por cada IP se guarda un contador en Redis con un TTL igual a la ventana. Cada petición lo incrementa. Si pasa del límite, el middleware responde **429 Too Many Requests** y no llega al controlador. Cuando el TTL vence, el contador se borra y el cliente puede volver a intentar."

**Demostración:**

1. Haz 6 logins con contraseña incorrecta: los 5 primeros dan 401 y el sexto 429.
2. Mira las cabeceras de cualquier respuesta: `RateLimit: limit=100, remaining=97, reset=60`.
3. En Redis: `docker compose exec redis redis-cli keys "rate-limit:*"`.

**Preguntas probables:**

- **¿Por qué el login solo cuenta los fallidos?** `skipSuccessfulRequests: true`: un usuario que entra bien no gasta intentos; solo se frena a quien está adivinando.
- **¿Por qué límites distintos?** El global es amplio para el uso normal; login y recuperación son sensibles y llevan un límite estricto.
- **¿Por qué guardar los contadores en Redis?** Si estuvieran en memoria se reiniciarían al reiniciar el servidor y cada instancia contaría por separado.
- **¿Cómo identifica al cliente?** Por la dirección IP.

---

## 9. Seguridad general (por si pregunta)

- `helmet`: agrega cabeceras HTTP de seguridad.
- `cors`: controla qué páginas web pueden llamar a la API. Con `CORS_ORIGIN` en el `.env` solo acepta esos orígenes; si está vacío acepta cualquiera (solo para desarrollo).
- `express.json({ limit: '1mb' })`: rechaza cuerpos demasiado grandes.
- Zod: valida y limpia todo lo que entra.
- Prisma: consultas parametrizadas, sin inyección SQL.
- `.env` está en `.gitignore`: los secretos no se suben al repositorio.

## 10. Orden sugerido para la demostración

1. `GET /api/health` → base de datos y Redis conectados.
2. `POST /api/auth/login` → muestra el token.
3. `GET /api/auth/me` y `PATCH /api/auth/me` → perfil.
4. `GET /api/users` con un rol sin permiso → 403; sin token → 401.
5. Un flujo del negocio: crear dueño → mascota → cita → factura.
6. `GET /api/roles` dos veces → `X-Cache: MISS` y luego `HIT`.
7. 6 logins fallidos → 429.
8. `POST /api/auth/forgot-password` → abrir el correo en Ethereal → login con la clave nueva.
9. `POST /api/auth/logout` → el token ya no sirve.
