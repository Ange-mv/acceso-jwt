# Acceso 15 — Autenticación JWT

Aplicación desarrollada con Node.js y Express para implementar autenticación y autorización mediante JSON Web Tokens.

## Funcionalidades

- Registro de usuarios con contraseña cifrada.
- Inicio de sesión con email y contraseña.
- Emisión de JWT con duración de 15 minutos.
- Almacenamiento del token en el frontend.
- Middleware para validar el encabezado Bearer.
- Ruta protegida de perfil.
- Autorización opcional mediante roles.
- Respuestas HTTP 400, 401, 403, 404 y 500.

## Tecnologías

- Node.js
- Express
- JSON Web Token
- bcryptjs
- dotenv
- File System con fs/promises
- HTML5
- CSS3
- JavaScript
- Fetch API

## Instalación

```bash
npm install
```

## Variables de entorno

Crear un archivo `.env` usando `.env.example`:

```env
PORT=3000
JWT_SECRET=REEMPLAZAR_POR_UNA_CLAVE_SEGURA
JWT_EXPIRES=15m
```

## Ejecución

```bash
npm run dev
```

Abrir:

```text
http://localhost:3000
```

## Usuarios de prueba

Usuario normal:

```text
Email: demo@mail.com
Contraseña: 123456
```

Administrador:

```text
Email: admin@mail.com
Contraseña: admin123
```

## Endpoints

### Registrar usuario

```http
POST /auth/register
```

```json
{
  "email": "nuevo@mail.com",
  "password": "abcdef"
}
```

### Iniciar sesión

```http
POST /auth/login
```

```json
{
  "email": "demo@mail.com",
  "password": "123456"
}
```

### Consultar perfil

```http
GET /api/perfil
Authorization: Bearer <token>
```

### Ruta administrativa

```http
GET /api/admin
Authorization: Bearer <token>
```

## Respuestas principales

- `200`: login o consulta correcta.
- `201`: usuario registrado.
- `400`: datos faltantes o inválidos.
- `401`: credenciales o token inválido.
- `403`: usuario autenticado sin permisos.
- `409`: email ya registrado.

## Autora

Angela Mena Vial