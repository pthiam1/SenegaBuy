# SenegaBuy - Guide de demarrage developpeur MVP

Ce document sert de premier fichier de travail pour l'equipe de developpement. Il fixe une base technique simple a dockeriser, a deployer et a faire evoluer sans bloquer le MVP.

## 1. Objectif technique

Construire une plateforme web moderne pour:
- afficher le catalogue,
- gerer le panier et la commande,
- integrer le paiement,
- suivre les statuts de commande,
- administrer les produits, les commandes et les points relais.

Le choix doit privilegier:
- un demarrage rapide,
- une maintenance simple,
- une bonne separation front / back,
- un deploiement facile avec Docker.

## 2. Stack recommandee

### Frontend web
- Next.js 15
- TypeScript
- Tailwind CSS
- shadcn/ui pour les composants
- TanStack Query pour les donnees serveur
- Zustand pour l'etat local leger
- React Hook Form + Zod pour les formulaires

### Backend API
- NestJS
- TypeScript
- Prisma ORM
- PostgreSQL
- Redis pour les files et le cache
- BullMQ pour les taches asynchrones
- Swagger/OpenAPI pour la documentation API

### Mobile plus tard
- Flutter si l'objectif est une seule base de code mobile robuste
- sinon React Native si l'equipe veut rester en TypeScript

## 3. Outils du marche a utiliser

### Developpement
- pnpm pour gerer les dependances rapidement
- Turborepo si on veut un monorepo front + back + shared
- ESLint + Prettier pour la qualite du code
- Husky + lint-staged pour les controles avant commit
- Vitest pour les tests unitaires
- Playwright pour les tests end-to-end

### Observabilite
- Sentry pour les erreurs front et back
- OpenTelemetry pour le tracing si le projet grossit
- PostHog pour l'analyse produit

### Service metier
- un fournisseur SMS adapte au Senegal pour l'OTP et les notifications
- un moyen de paiement integrable via API ou webhooks pour Wave / Orange Money

## 4. Architecture proposee

### Option recommandee: monorepo

Structure simple:

```text
senegabuy/
  apps/
    web/
    api/
  packages/
    ui/
    config/
    shared/
  infra/
  docker/
  docs/
```

Avantages:
- partage des types et validations,
- plus facile a maintenir,
- deploiement clair,
- base ideale pour ajouter mobile ou admin plus tard.

## 5. Conteneurisation Docker

### Principe
- un conteneur pour le front Next.js,
- un conteneur pour l'API NestJS,
- un conteneur PostgreSQL,
- un conteneur Redis si necessaire,
- un seul fichier docker-compose.yml pour le developpement local.

### En developpement
- hot reload actif pour le front et le back,
- volumes relies au code source,
- base de donnees persistante,
- reseau commun entre les services.

### En production
- images multi-stage,
- utilisateur non root,
- variables d'environnement injectees au lancement,
- migration Prisma executee avant le demarrage,
- healthcheck pour chaque service.

## 6. Configuration cible pour le MVP

### Frontend
- page d'accueil catalogue,
- page produit,
- panier,
- authentification OTP,
- suivi de commande,
- espace admin simple.

### Backend
- auth OTP,
- gestion utilisateurs,
- catalogue produits,
- panier,
- commandes,
- paiements,
- notifications,
- points relais,
- administration.

## 7. Modele de deploiement simple

### Local
```bash
docker compose up --build
```

### Production
- build des images via CI,
- push vers un registry,
- deploiement sur un VPS, Docker host ou plateforme cloud,
- migration base de donnees au lancement,
- sauvegarde quotidienne de PostgreSQL.

## 8. Recommandation de demarrage

Pour le MVP, je recommande:
- Next.js + NestJS + PostgreSQL + Redis,
- Docker Compose pour local et staging,
- Prisma pour la base,
- Swagger pour documenter l'API,
- Sentry et Playwright des le debut.

## 9. Prochaines etapes pour l'equipe

1. Creer le monorepo.
2. Generer les squelettes Next.js et NestJS.
3. Ajouter Docker et docker-compose.
4. Definir le schema PostgreSQL avec Prisma.
5. Brancher l'auth OTP et le catalogue.

## 10. Regle de cadrage

Le MVP doit rester simple. Toute fonctionnalite non indispensable au flux commande -> paiement -> suivi -> retrait doit etre gardee pour la V2.