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
tp2/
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

Le fichier `.env.example` donne un modèle des variables nécessaires :

```env
DB_NAME=tp2db
DB_USER=tp2user
DB_PASSWORD=change-moi
```

En local, j'utilise un fichier `.env` avec les vraies valeurs. Ce fichier est ignoré par Git, car il peut contenir des informations sensibles.

## Lancement

Depuis la racine du projet :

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
Utilisateur : valeur de DB_USER
Mot de passe : valeur de DB_PASSWORD
Base de données : valeur de DB_NAME
```

Avec le fichier `.env` utilisé en local, cela correspond par exemple à :

```text
Serveur : database
Utilisateur : tp2user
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

La base utilise un volume nommé `postgres_data`, ce qui permet de garder les messages après un `docker compose down` classique.

Le service `api` attend que PostgreSQL soit prêt grâce au `healthcheck`.

Le frontend passe par Nginx et redirige les appels `/api` vers le service `api`. Cela évite de mettre une URL d'API en dur dans le navigateur.

Deux réseaux sont utilisés : `frontend` pour les services accessibles côté navigateur, et `backend` pour la communication interne avec PostgreSQL. Le service `database` n'a pas de port publié vers la machine hôte.
