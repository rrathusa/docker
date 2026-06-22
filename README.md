# TP1 - Réparer une image Docker cassée

## Objectif

Dans ce TP, il fallait reprendre un Dockerfile qui fonctionne, mais qui n'est pas vraiment propre pour une utilisation en production.

Le but était de corriger plusieurs points :

* réduire la taille de l'image ;
* enlever les secrets présents dans le Dockerfile ;
* éviter de lancer le conteneur en root ;
* mieux utiliser le cache Docker ;
* supprimer les outils inutiles ;
* ajouter un fichier `.dockerignore`.

Je n'ai pas modifié le code de l'application. Les changements concernent uniquement Docker.

---

## 1. Diagnostic du Dockerfile initial

|  Ligne | Problème trouvé                                                                      | Conséquence                                                                          |
| -----: | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
|      1 | L'image `node:18` est trop lourde pour une petite application Node.js.               | L'image finale est plus grosse et contient plus de paquets que nécessaire.           |
|      6 | Une clé API est écrite directement dans le Dockerfile.                               | Le secret peut être retrouvé avec `docker inspect` ou `docker history`.              |
|      7 | Le mot de passe de base de données est aussi écrit en dur.                           | Si l'image est partagée, le mot de passe peut fuiter.                                |
|      8 | L'adresse de la base de données est figée dans l'image.                              | L'image devient moins pratique à utiliser entre dev, test et production.             |
|     11 | `COPY . .` copie tout le dossier dans l'image.                                       | Des fichiers inutiles ou sensibles peuvent se retrouver dans l'image.                |
|  11-15 | Le code est copié avant `npm install`.                                               | Le cache Docker est mal utilisé, donc `npm install` peut être relancé inutilement.   |
|     15 | `npm install` installe aussi les dépendances de développement.                       | L'image est plus lourde que nécessaire.                                              |
|  19-25 | Des outils comme `curl`, `wget`, `vim`, `git`, `htop` et `net-tools` sont installés. | Ces outils ne servent pas à lancer l'application et augmentent la surface d'attaque. |
| Global | Aucun utilisateur non-root n'est défini.                                             | Le conteneur tourne en root par défaut.                                              |
| Global | Il n'y a pas de `.dockerignore`.                                                     | Le contexte de build peut contenir des fichiers inutiles ou sensibles.               |

---

## 2. Corrections apportées

J'ai corrigé le Dockerfile pour avoir une image plus propre.

J'ai d'abord remplacé l'image de base par une image Alpine plus légère. Ensuite, j'ai séparé les étapes pour garder uniquement ce qui est utile dans l'image finale.

J'ai aussi changé l'ordre des copies :

```dockerfile
COPY package*.json ./
RUN npm install --omit=dev

COPY index.js ./
```

Cet ordre permet de mieux utiliser le cache Docker. Si je modifie seulement `index.js`, Docker n'a pas besoin de refaire toute l'installation npm.

J'ai utilisé :

```bash
npm install --omit=dev
```

Cela permet de ne pas installer les dépendances de développement dans l'image finale.

Les secrets ont été supprimés du Dockerfile. Ils ne doivent pas être stockés directement dans une image Docker.

J'ai aussi ajouté un utilisateur `node` pour éviter de lancer l'application en root.

---

## 3. Fichier `.dockerignore`

J'ai ajouté un fichier `.dockerignore` pour éviter d'envoyer des fichiers inutiles dans le build Docker.

Il exclut par exemple :

* `node_modules`
* `dist`
* `.env`
* `.git`
* fichiers d'IDE
* logs
* fichiers `.docx`

Cela permet d'avoir un contexte de build plus propre.

---

## 4. Tests effectués

### Build de l'image corrigée

```bash
docker build --no-cache -t tp1:corrige .
```

### Vérification de la taille

```bash
docker images tp1:corrige
```

Résultat obtenu :

```text
tp1:corrige   90.1MB
```

L'image est donc bien inférieure à 200MB.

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

Puis ouverture dans le navigateur :

```text
http://localhost:3000
```

L'application démarre correctement sur le port 3000.

### Vérification des secrets

```bash
docker inspect tp1:corrige | grep -E "API_KEY|DB_PASSWORD|DB_HOST" || echo "OK : aucun secret trouvé"
```

Cette commande permet de vérifier que les secrets présents au départ ne sont plus dans l'image corrigée.

---

## 5. Bonus : Trivy

Pour scanner l'image corrigée avec Trivy :

```bash
docker run --rm \
  -v /var/run/docker.sock:/var/run/docker.sock \
  ghcr.io/aquasecurity/trivy:latest image \
  --severity CRITICAL,HIGH tp1:corrige
```

---

## Conclusion

La version corrigée respecte les objectifs du TP.

L'image est plus légère, les secrets ne sont plus présents, le cache Docker est mieux utilisé, les outils inutiles ont été retirés et le conteneur s'exécute avec un utilisateur non-root.
