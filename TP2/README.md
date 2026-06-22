# TP2 — Docker Compose

## Objectif

Ce TP met en place une application multi-services avec Docker Compose :

- un frontend servi par Nginx ;
- une API Node.js ;
- une base PostgreSQL ;
- Adminer pour gérer la base de données.

L'application permet d'ajouter des messages depuis le navigateur. Les messages sont enregistrés dans PostgreSQL.

## Structure

```text
TP2/
├── api/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── index.js
│   └── package.json
├── frontend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── default.conf
│   └── index.html
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
└── rapport_tp2.md
```

## Variables d'environnement

Le fichier `.env.example` donne les variables nécessaires :

```env
DB_NAME=tp2db
DB_USER=tp2user
DB_PASSWORD=tp2_password_local
```

En local, le fichier `.env` permet à Docker Compose de récupérer ces valeurs. Il est ignoré par Git car il peut contenir des données sensibles.

## Lancement

```bash
docker compose up --build
```

## Accès

- Frontend : http://localhost:8080
- API directe : http://localhost:3000/messages
- Healthcheck API : http://localhost:3000/health
- Adminer : http://localhost:8081

## Connexion à Adminer

```text
Système : PostgreSQL
Serveur : database
Utilisateur : tp2user
Mot de passe : tp2_password_local
Base de données : tp2db
```

## Commandes utiles

```bash
docker compose ps
docker compose logs -f
docker compose down
docker compose down -v
```

## Points importants

La base utilise un volume nommé `postgres_data`, ce qui permet de garder les messages même si les conteneurs sont supprimés.

Le service `api` attend que PostgreSQL soit prêt grâce au `healthcheck`.

Le frontend passe par Nginx et redirige les appels `/api` vers le service `api`. Cela évite de mettre une URL d'API en dur dans le code HTML.

Deux réseaux sont utilisés : `frontend` pour les services accessibles côté navigateur, et `backend` pour la communication interne avec PostgreSQL.
