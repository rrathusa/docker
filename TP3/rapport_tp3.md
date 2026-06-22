# Rapport TP3 — Conteneurisation de TaskFlow

## 1. Présentation

Le TP3 consiste à conteneuriser l'application TaskFlow avec Docker et Docker Compose. L'objectif est de pouvoir lancer toute l'application avec une seule commande, sans installer Node.js, Redis ou Nginx directement sur la machine.

La stack contient trois services :

- `frontend` : interface web servie par Nginx ;
- `backend` : API REST Node.js / Express ;
- `cache` : Redis, utilisé pour stocker les tâches.

## 2. Backend Node.js

Le backend est placé dans le dossier `backend/`. Son Dockerfile utilise `node:20-alpine`, ce qui permet d'avoir une image légère.

Le fichier `package*.json` est copié avant le code source pour profiter du cache Docker. Les dépendances sont installées avec :

```bash
npm install --omit=dev
```

Le backend expose le port `3001` et propose plusieurs routes :

| Route | Méthode | Rôle |
|---|---|---|
| `/health` | GET | Vérifier que l'API répond |
| `/ready` | GET | Vérifier que Redis répond |
| `/tasks` | GET | Lister les tâches |
| `/tasks` | POST | Ajouter une tâche |
| `/tasks/:id/toggle` | PATCH | Marquer une tâche comme terminée ou non |
| `/tasks/:id` | DELETE | Supprimer une tâche |
| `/tasks` | DELETE | Supprimer toutes les tâches |

Le backend ne stocke pas les données en mémoire locale. Les tâches sont enregistrées dans Redis.

## 3. Frontend Nginx

Le frontend est placé dans le dossier `frontend/`. Il est servi par Nginx et exposé sur :

```text
http://localhost:8082
```

Le frontend n'appelle pas directement `http://localhost:3001`. Il utilise plutôt le chemin `/api`. Nginx redirige ensuite les requêtes vers le service backend :

```nginx
location /api/ {
    proxy_pass http://backend:3001/;
}
```

Cette configuration montre que les services Docker Compose communiquent par nom de service.

## 4. Redis et persistance

Redis est utilisé avec l'image officielle :

```text
redis:7-alpine
```

Le service `cache` n'a pas de port exposé vers la machine hôte. Il est uniquement accessible par le backend via le réseau Docker interne et le nom `cache`.

Un volume nommé `redis_data` est déclaré pour conserver les tâches :

```yaml
volumes:
  redis_data:
```

Redis est lancé avec l'option `--appendonly yes`, ce qui améliore la persistance des données.

## 5. Réseaux Docker

Deux réseaux sont utilisés :

- `frontend` : réseau entre le frontend et le backend ;
- `backend` : réseau interne entre le backend et Redis.

Le réseau `backend` est déclaré avec `internal: true`. Cela limite l'exposition du cache Redis.

## 6. Healthchecks et stabilité

Redis possède un healthcheck basé sur :

```bash
redis-cli ping
```

Le backend attend que Redis soit sain avant de démarrer grâce à :

```yaml
depends_on:
  cache:
    condition: service_healthy
```

Le backend possède aussi un healthcheck HTTP sur `/health`. Cela permet à Docker Compose de vérifier que l'API répond correctement.

## 7. Vérifications réalisées

Commandes principales :

```bash
docker compose up --build
docker compose ps
```

Tests attendus :

```text
Frontend : http://localhost:8082
Backend healthcheck : http://localhost:3001/health
```

Résultat attendu pour le backend :

```json
{"status":"ok"}
```

Vérification Redis :

```bash
docker compose ps
```

Le service `cache` ne doit pas afficher de port publié comme `0.0.0.0:6379->6379/tcp`.

Test de persistance :

```bash
docker compose down
docker compose up -d
```

Les tâches créées avant l'arrêt doivent rester visibles après le redémarrage, car elles sont conservées dans le volume `redis_data`.

## 8. Conclusion

Cette version respecte les critères du TP3 : lancement avec une seule commande, frontend accessible, backend accessible, Redis utilisé sans exposition externe, volume persistant, variables d'environnement documentées et fichiers Docker propres.
