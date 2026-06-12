# SenegaBuy Backend

Backend NestJS securise pour le MVP SenegaBuy.

## Stack

- NestJS
- Prisma
- PostgreSQL
- Redis
- JWT + OTP
- Swagger
- Docker

## Lancement local

1. Copier `.env.example` en `.env`.
2. Installer les dependances.
3. Generer Prisma.
4. Lancer les migrations.
5. Demarrer l'API.

Exemple:

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run start:dev
```

## Docker

```bash
docker compose up --build
```

Le conteneur PostgreSQL est expose sur le port 5432.
L'API expose le port 6000.
En local hors Docker, utilisez `localhost:5432` dans `DATABASE_URL`.

## URLs utiles

- API: `http://localhost:6000/api`
- Swagger: `http://localhost:6000/docs`
- Health: `http://localhost:6000/api/health/ping`
