# TP1 - Réparer une image Docker cassée

## Objectif

Le but du TP est de corriger un Dockerfile qui fonctionne, mais qui n'est pas propre pour une utilisation en production.

J'ai donc travaillé sur plusieurs points :

* réduire la taille de l'image ;
* supprimer les secrets présents dans l'image ;
* éviter de lancer le conteneur en root ;
* mieux utiliser le cache Docker ;
* retirer les outils inutiles ;
* ajouter un fichier `.dockerignore`.

L'application Node.js fournie n'a pas été modifiée. Les changements concernent uniquement la partie Docker.

---

## 1. Diagnostic du Dockerfile initial

|  Ligne | Problème trouvé                                                                      | Conséquence                                                                          |
| -----: | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
|      1 | L'image `node:18` est trop lourde pour cette application.                            | L'image finale est plus grosse et contient plus de paquets inutiles.                 |
|      6 | Une clé API est écrite directement dans le Dockerfile.                               | Le secret peut être visible avec `docker inspect` ou `docker history`.               |
|      7 | Le mot de passe de base de données est écrit en dur.                                 | Si l'image est partagée, le mot de passe peut fuiter.                                |
|      8 | L'adresse de la base de données est figée dans l'image.                              | L'image est moins portable entre dev, test et production.                            |
|     11 | `COPY . .` copie tout le dossier dans l'image.                                       | Des fichiers inutiles ou sensibles peuvent être copiés.                              |
|  11-15 | Le code est copié avant `npm install`.                                               | Le cache Docker est mal utilisé, donc `npm install` peut se relancer inutilement.    |
|     15 | `npm install` installe aussi les dépendances de développement.                       | L'image est plus lourde que nécessaire.                                              |
|  19-25 | Des outils comme `curl`, `wget`, `vim`, `git`, `htop` et `net-tools` sont installés. | Ces outils ne servent pas à lancer l'application et augmentent la surface d'attaque. |
| Global | Aucun utilisateur non-root n'est défini.                                             | Le conteneur tourne en root par défaut.                                              |
| Global | Il n'y a pas de `.dockerignore`.                                                     | Le contexte de build peut contenir des fichiers inutiles ou sensibles.               |

---

## 2. Corrections apportées

J'ai remplacé l'image de base par une image Alpine plus légère.

J'ai aussi utilisé un build en deux étapes pour garder uniquement les fichiers nécessaires dans l'image finale.

Les fichiers `package*.json` sont copiés avant `index.js`. Cela permet à Docker de garder l'installation npm en cache si seul le code change.

J'ai installé uniquement les dépendances nécessaires en production avec :

```bash
npm install --omit=dev
```

Les variables sensibles ont été retirées du Dockerfile. Elles ne doivent pas être stockées directement dans une image Docker.

J'ai aussi ajouté un utilisateur `node` pour éviter de lancer le conteneur en root.

---

## 3. Fichier `.dockerignore`

J'ai ajouté un fichier `.dockerignore` pour exclure les fichiers qui ne doivent pas être envoyés dans l'image :

* `node_modules`
* `dist`
* `.env`
* `.git`
* fichiers d'IDE
* fichiers de logs
* fichiers `.docx`

Cela permet d'avoir un contexte de build plus propre.

---

## 4. Tests effectués

### Build de l'image corrigée

```bash
docker build --no-cache -t tp1:corrige .
```

### Taille de l'image

```bash
docker images tp1:corrige
```

Résultat obtenu :

```text
tp1:corrige   90.1MB
```

L'image est bien inférieure à la limite demandée de 200MB.

### Vérification de l'utilisateur

```bash
docker run --rm tp1:corrige whoami
```

Résultat obtenu :

```text
node
```

Le conteneur ne tourne donc pas en root.

### Lancement de l'application

```bash
docker run --rm -p 3000:3000 tp1:corrige
```

L'application est accessible dans le navigateur :

```text
http://localhost:3000
```

### Vérification des secrets

```bash
docker inspect tp1:corrige | grep -E "API_KEY|DB_PASSWORD|DB_HOST" || echo "OK : aucun secret trouvé"
```

Cette commande permet de vérifier que les secrets présents dans le Dockerfile initial ne sont plus dans l'image corrigée.

---

## 5. Bonus : scan Trivy

Pour scanner l'image corrigée avec Trivy :

```bash
docker run --rm \
  -v /var/run/docker.sock:/var/run/docker.sock \
  ghcr.io/aquasecurity/trivy:latest image \
  --severity CRITICAL,HIGH tp1:corrige
```

Pour comparer avec l'image de départ :

```bash
docker build -f Dockerfile.casse -t tp1:casse .

docker run --rm \
  -v /var/run/docker.sock:/var/run/docker.sock \
  ghcr.io/aquasecurity/trivy:latest image \
  --severity CRITICAL,HIGH tp1:casse
```

---

## Conclusion

La version corrigée respecte les objectifs du TP.

L'image est plus légère, les secrets ne sont plus présents, le cache Docker est mieux utilisé, les outils inutiles ont été retirés et le conteneur s'exécute avec un utilisateur non-root.
