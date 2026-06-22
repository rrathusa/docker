# Rapport TP2 — Docker Compose

## 1. Présentation

Le TP2 consiste à lancer une stack Docker Compose composée de plusieurs services. J'ai séparé l'application en quatre services : `frontend`, `api`, `database` et `adminer`.

Le frontend est servi par Nginx. L'API est une application Node.js qui communique avec PostgreSQL. La base de données PostgreSQL stocke les messages. Adminer permet de visualiser la base depuis un navigateur.

## 2. Services

| Service | Rôle | Image / build | Port |
|---|---|---|---|
| `frontend` | Interface web | build `./frontend` avec Nginx | `8080:80` |
| `api` | API Node.js | build `./api` | `3000:3000` |
| `database` | Base PostgreSQL | `postgres:16-alpine` | non exposé |
| `adminer` | Administration BDD | `adminer:4` | `8081:8080` |

## 3. Volumes

Un volume Docker nommé `postgres_data` est utilisé pour stocker les données PostgreSQL dans `/var/lib/postgresql/data`.

Grâce à ce volume, les messages restent disponibles après un `docker compose down` classique.

## 4. Variables d'environnement

Les variables de connexion à PostgreSQL sont déclarées dans un fichier `.env` local.

Le fichier `.env.example` sert de modèle :

```env
DB_NAME=tp2db
DB_USER=tp2user
DB_PASSWORD=change-moi
```

Le vrai fichier `.env` est ignoré par Git grâce au `.gitignore`. Cela évite de mettre le mot de passe directement dans le dépôt.

Dans `docker-compose.yml`, le mot de passe est seulement référencé avec `${DB_PASSWORD}`.

## 5. Réseaux

Deux réseaux Docker sont créés :

- `frontend` : réseau utilisé par le frontend, l'API et Adminer ;
- `backend` : réseau interne utilisé par l'API, PostgreSQL et Adminer.

Le réseau `backend` est en `internal: true`, ce qui limite l'exposition de la base de données. PostgreSQL n'est pas publié sur un port de la machine hôte.

## 6. Santé des services

Le service PostgreSQL possède un `healthcheck` avec `pg_isready`. Le service API démarre seulement quand la base est prête grâce à :

```yaml
depends_on:
  database:
    condition: service_healthy
```

Cela évite que l'API tente de se connecter trop tôt à PostgreSQL.

## 7. Frontend et proxy Nginx

Le frontend appelle l'API via le chemin `/api`. Nginx redirige ensuite les requêtes vers le service `api` :

```nginx
location /api/ {
    proxy_pass http://api:3000/;
}
```

Cette solution utilise le réseau interne Docker Compose et évite de dépendre d'une URL codée en dur dans le navigateur.

## 8. Commandes de test

```bash
docker compose up --build
docker compose ps
curl http://localhost:3000/health
```

Accès navigateur :

```text
Frontend : http://localhost:8080
API : http://localhost:3000/messages
Adminer : http://localhost:8081
```

Connexion Adminer :

```text
Système : PostgreSQL
Serveur : database
Utilisateur : valeur de DB_USER
Mot de passe : valeur de DB_PASSWORD
Base : valeur de DB_NAME
```

## 9. Conclusion

La stack respecte les objectifs du TP2 : plusieurs services, Docker Compose, volume persistant, variables d'environnement, Adminer, réseaux séparés et démarrage contrôlé grâce au healthcheck.
