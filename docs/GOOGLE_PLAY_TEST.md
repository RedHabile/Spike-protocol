# Spike Protocol — préparation Google Play

## Configuration Android préparée

- Nom : Spike Protocol
- Identifiant d'application : `com.redhabile.spikeprotocol`
- Version initiale : `0.1.0`
- Code de version initial : `1`
- SDK minimum : Android 7.0 / API 24
- SDK cible : Android 16 / API 36
- Schéma WebView : HTTPS
- Contenu mixte HTTP : désactivé
- Permission nécessaire au fonctionnement en ligne : Internet
- Publicités : aucune publicité intégrée
- Fiche française : `fastlane/metadata/android/fr-FR/`

La plateforme Android est générée dans le workflow de compilation. L'APK de test est produit automatiquement. Le bundle AAB de publication est produit uniquement lorsque la clé de signature officielle est configurée.

## Récupérer la version de test

1. Ouvrir l'onglet Actions du dépôt GitHub.
2. Ouvrir le workflow **Android test build**.
3. Télécharger l'artefact `spike-protocol-android-test-apk`.
4. Installer l'APK sur un appareil Android de test et vérifier les commandes tactiles, les connexions, la boutique, les sauvegardes et les classements.

## Signature du bundle Google Play

Un parent ou représentant légal titulaire du compte développeur doit gérer cette étape. La clé de signature de téléversement ne doit jamais être ajoutée au dépôt.

Configurer ces quatre secrets GitHub dans les paramètres du dépôt :

- `ANDROID_UPLOAD_KEYSTORE_BASE64` : contenu du fichier de clé encodé en Base64.
- `ANDROID_UPLOAD_KEYSTORE_PASSWORD` : mot de passe du fichier.
- `ANDROID_UPLOAD_KEY_ALIAS` : alias de la clé.
- `ANDROID_UPLOAD_KEY_PASSWORD` : mot de passe de la clé.

Une fois configurés, le workflow génère aussi `spike-protocol-google-play-aab`, à téléverser dans le canal de test interne de Play Console. Conserver une copie sécurisée de la clé et ne pas la remplacer entre deux versions.

## Éléments Play Console à finaliser par le titulaire adulte

- Créer l'application et vérifier que l'identifiant est exactement `com.redhabile.spikeprotocol`.
- Compléter les coordonnées du développeur et l'adresse de contact.
- Héberger une politique de confidentialité publique, avec les coordonnées de contact et les règles réelles de conservation/suppression des données.
- Déclarer les données utilisées : adresse e-mail de compte, identifiant de compte, pseudo, progression, scores et temps de jeu synchronisés.
- Compléter la section Sécurité des données et le questionnaire de classification du contenu.
- Déclarer qu'il n'y a pas de publicité tant que le jeu n'en contient pas.
- Définir le public cible et les éventuelles restrictions d'âge selon le contenu réel.
- Ajouter les captures d'écran, l'icône 512 × 512 et la bannière graphique demandée par Play Console.
- Effectuer le test interne, puis le test fermé si Play Console l'exige pour ce compte.

## Important

Cette préparation ne publie rien sur Google Play et ne crée pas de compte développeur. La fiche, les déclarations légales, la classification et la diffusion doivent être validées dans Play Console par un adulte responsable. Les données déclarées ci-dessus doivent être vérifiées avant toute soumission.
