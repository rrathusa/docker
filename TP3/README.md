# TP3 — Conteneurisation de TaskFlow

## Objectif

Ce projet correspond au TP3 DevOps : conteneuriser l'application **TaskFlow** afin qu'une personne qui clone le dépôt puisse lancer toute la stack avec une seule commande.

La stack contient :

- un frontend statique servi par Nginx ;
- un backend Node.js / Express ;
- un cache Redis utilisé pour stocker les tâches ;
- un volume Docker pour conserver les données Redis.

## Structure du projet

```text
TP3/
├── backend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── default.conf
│   └── index.html
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── README.md
└── rapport_tp3.md
```

## Services

| Service | Rôle | Image / build | Accès |
|---|---|---|---|
| `frontend` | Interface web TaskFlow | build `./frontend` avec Nginx | http://localhost:8082 |
| `backend` | API REST Node.js | build `./backend` | http://localhost:3001 |
| `cache` | Stockage Redis | `redis:7-alpine` | non exposé |

Redis n'a pas de section `ports:` dans le fichier Compose. Il est donc accessible seulement depuis le réseau Docker interne, par le backend, avec le nom de service `cache`.

## Variables d'environnement

Le fichier `.env.example` sert de modèle :

```env
APP_ENV=local
FRONTEND_PORT=8082
BACKEND_PORT=3001
REDIS_HOST=cache
REDIS_PORT=6379
```

Pour un lancement local, Docker Compose peut utiliser ces valeurs par défaut. Aucun secret n'est écrit en dur dans `docker-compose.yml`.

## Lancement

Depuis le dossier `TP3/` :

```bash
docker compose up --build
```

## Vérifications

Frontend :

```text
http://localhost:8082
```

Backend :

```text
http://localhost:3001/health
```

Résultat attendu :

```json
{"status":"ok"}
```

Liste des tâches :

```text
http://localhost:3001/tasks
```

Vérifier que Redis n'est pas exposé :

```bash
docker compose ps
```

Le service `cache` ne doit pas afficher :

```text
0.0.0.0:6379->6379/tcp
```

## Persistance Redis

Redis utilise un volume nommé `redis_data` :

```yaml
volumes:
  redis_data:
```

Pour vérifier la persistance :

```bash
# 1. Ajouter quelques tâches depuis le frontend
# 2. Arrêter la stack sans supprimer le volume
docker compose down

# 3. Relancer en arrière-plan
docker compose up -d
```

Les tâches doivent toujours apparaître sur le frontend.

Attention : la commande suivante supprime aussi les données Redis :

```bash
docker compose down -v
```

## Commandes utiles

```bash
docker compose up --build
docker compose ps
docker compose logs -f
docker compose down
docker compose down -v
```

## Points importants

- Le backend utilise `node:20-alpine`.
- Le frontend utilise `nginx:1.27-alpine`.
- Redis utilise `redis:7-alpine`.
- Les tâches sont stockées dans Redis.
- Redis est persistant grâce au volume `redis_data`.
- Redis n'est pas exposé sur la machine hôte.
- Le backend attend que Redis soit sain grâce au `healthcheck`.
- Le frontend passe par Nginx avec `/api`, ce qui évite de coder l'URL complète du backend dans le navigateur.
