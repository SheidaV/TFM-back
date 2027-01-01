# WePlanet API (backend)

API REST de WePlanet, una aplicación web para planificar viajes en grupo. NestJS, TypeORM y PostgreSQL.

- Swagger: https://tfm-back-f9l4.onrender.com/api
- Frontend: https://github.com/SheidaV/TFM-front

## Instalación

Requiere Node.js 24 y PostgreSQL 18. Crear primero la base de datos:

```sql
CREATE USER "weplanet-user" WITH PASSWORD 'weplanet';
CREATE DATABASE weplanet OWNER "weplanet-user";
```

```bash
npm install
cp .env.example .env
npm run migration:run     # crea las tablas
npm run start:dev         # http://localhost:3000/api
```

Para buscar lugares hace falta una clave gratuita de [Geoapify](https://www.geoapify.com) en `GEOAPIFY_API_KEY`. Sin ella, el destino se escribe a mano.

## Otros comandos

```bash
npm test
npm run lint
npm run admin:make -- correo@ejemplo.com     # da el rol de administración
```

## Despliegue

Render publica la rama `main` con `npm run start:render`, que aplica las migraciones y arranca la API. La base de datos está en Neon.
