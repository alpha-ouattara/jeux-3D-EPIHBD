# Balade 3D au Mémorial Thomas Sankara — 19 ans d'Épiphanie ✨

Application web 3D interactive (Vite + TypeScript + Three.js), 100 % procédurale et optimisée mobile, créée pour les **19 ans d'Épiphanie le 1er janvier 2027**.

## Démarrage rapide
1. Installe les dépendances (une seule fois) :
   ```bash
   npm install
   ```
2. Lance en local :
   ```bash
   npm run dev
   ```
   *(Ou double-clique directement sur `lancer.bat`)*
3. Compile pour la mise en ligne (Vercel / Netlify) :
   ```bash
   npm run build
   ```
   Le dossier léger prêt à déployer est généré dans `dist/`.

## Personnalisation facile
- **Tous les textes, dialogues, code secret (`0101`) et lettre finale** sont centralisés dans `src/content.ts`.
- **Message vocal optionnel** : dépose simplement un fichier `public/voice-note.mp3` — le lecteur audio apparaîtra automatiquement dans la carte finale. S'il est absent, rien ne s'affiche.
- **QR Code en forme de cœur pour WhatsApp** : ouvre `qr-coeur.html`, colle le lien déployé (Vercel / Netlify) et télécharge le PNG prêt à envoyer.
