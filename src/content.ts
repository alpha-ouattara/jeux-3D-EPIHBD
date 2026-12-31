/**
 * ============================================================================
 *  CONTENU PERSONNALISABLE — BALADE AU MÉMORIAL THOMAS SANKARA (19 ANS)
 * ============================================================================
 *  Modifie librement tous les textes, prénoms, messages et le chemin vocal
 *  ci-dessous sans avoir à toucher au code 3D.
 */

export const CONTENT = {
  recipientName: 'Épiphanie',
  senderName: 'Alpha',
  age: 19,
  dateLabel: '1er janvier 2027',
  secretCode: '0101',

  // Étape 0 : Écran d'accueil « Invitation officielle »
  intro: {
    eyebrow: 'RÉPUBLIQUE DES BEAUX SOUVENIRS · OUAGADOUGOU',
    subject: 'Objet : Invitation officielle — Balade au Mémorial Thomas Sankara (Édition spéciale 19 ans)',
    subtitle: 'Une promenade nocturne sous les étoiles, pensée rien que pour toi en ce 1er janvier 2027.',
    codeLabel: 'Code d\'ouverture des grilles',
    codeHint: 'Indice : Ta date spéciale (JJMM)',
    codeError: 'Hmm, ce n\'est pas le bon code… pense au 1er janvier (0101) ✨',
    unlockButton: 'Ouvrir les grilles ✨',
    skipButton: 'Passer',
    soundToggleLabel: 'Ambiance sonore douce activée',
    controlsNote: 'Mobile : joystick à gauche + glisser l\'écran pour tourner la caméra · PC : ZQSD / Flèches + souris + E'
  },

  // Objectifs affichés dans le HUD en haut
  objectives: {
    meetAlpha: 'Va retrouver Alpha au début de l\'allée',
    followAlphaTo: (standName: string, step: number, total: number) =>
      `Suis Alpha jusqu'au stand ${step}/${total} : ${standName}`,
    goToMemorial: 'Suis Alpha jusqu\'au pied du Mémorial Thomas Sankara ✨',
    finaleDone: 'Joyeux 19e anniversaire Épiphanie ! 🎆'
  },

  // Étape 1 : Dialogue d'accueil d'Alpha & remise du bouquet
  alphaDialogue: {
    speaker: 'Alpha',
    badge: 'Au début de l\'allée',
    paragraphs: [
      'Joyeux 19e anniversaire, Épiphanie ! Et bonne année 2027 ✨',
      'Tu m\'avais promis qu\'on viendrait se balader ensemble au Mémorial Thomas Sankara… En attendant notre vraie sortie là-bas, j\'ai voulu t\'offrir cette petite promenade sous les étoiles. C\'est pas ton vrai cadeau d\'anniversaire bien sûr !!!',
      'Tiens, j\'ai apporté quelque chose pour commencer la soirée. Ensuite, suis-moi : je vais te guider d\'un stand à l\'autre !'
    ],
    acceptButton: 'Accepter les fleurs et suivre Alpha 💐',
    followUpToast: 'Alpha t\'invite à le suivre ! Rejoins-le au premier stand : le Banc d\'Échecs ♟️'
  },

  // Messages d'invitation d'Alpha entre chaque stand
  guideTransitions: {
    toAlloco: 'Alpha : « Bien joué ! Suis-moi maintenant au Kiosque Alloco & Épiphanitamol 🍽️ »',
    toGarden: 'Alpha : « Viens voir le dernier stand : ton Jardin Créatif WATE CRÉATIONS 🌸 »',
    toMemorial: 'Alpha : « Tous les stands sont faits ! Suis-moi au pied du Mémorial pour la surprise finale ✨ »'
  },

  // Étape 2 : Les 3 zones souvenirs
  souvenirs: {
    chess: {
      id: 'chess',
      label: 'Découvrir · Banc d\'Échecs',
      title: 'Le Banc d\'Échecs — « Tu devrais me battre aux échecs en janvier, voici l\'occasion de le faire »',
      subtitle: 'Défi rapide : trouve le Mat en 1 coup avec les Blancs !',
      instruction: 'Sélectionne ta Dame blanche (♕ en f3) puis déplace-la sur la case qui fait Échec et Mat au Roi noir.',
      hintText: 'Indice : la case f7 est protégée par ton Fou en c4… ♕×f7# !',
      wrongMoveText: 'Presque ! Regarde la case f7 protégée par ton Fou blanc en c4 😉',
      victoryTitle: 'Échec et mat ! 👑',
      victoryMessage:
        'Échec et mat ! Mission Janvier 2027 accomplie : l\'élève a officiellement battu le Maître incontesté.',
      closeButton: 'Continuer la balade'
    },
    alloco: {
      id: 'alloco',
      label: 'Découvrir · Kiosque Alloco',
      title: 'Kiosque « Alloco & Pharmacie Épiphanitamol »',
      rxHeader: 'ORDONNANCE OFFICIELLE · N° 19-2027',
      drugName: 'Épiphanitamol 1000 mg',
      dosage: 'Posologie : À prendre sans modération contre la fatigue des cours et les insomnies en fuseau horaire GMT-4.',
      effects: 'Effets secondaires constatés : sourires spontanés, bonne humeur contagieuse et fous rires tardifs.',
      vipTitle: '🎟️ BON VIP OFFICIEL — SORTIE ALLOCO',
      vipText:
        'Valable pour une assiette royale d\'allocos bien dorés, accompagnée d\'une boisson fraîche servie dans un joli gobelet à paille rose (pour bien penser à boire de l\'eau 🧋✨). Zéro date d\'expiration.',
      motoJoke:
        'Bonus inclus : un étui spécial « anti-perte certifié » pour garder tes papiers de moto bien en sécurité cette année 🛵😄',
      closeButton: 'Garder mon Bon VIP'
    },
    garden: {
      id: 'garden',
      label: 'Découvrir · Jardin Créatif',
      title: 'Le Jardin Créatif — « Plantes & WATE CRÉATIONS »',
      badge: 'ATELIER SOUS LES ÉTOILES',
      paragraphs: [
        'Entre la peinture, le DIY et l\'univers de WATE CRÉATIONS, tu as ce don rare de transformer les petites choses simples en quelque chose de vivant et lumineux.',
        'Que tes 19 ans fassent éclore encore plus de projets, de couleurs et de fierté. J\'ai pas eu le temps de faire mieux que "faire fleurir le jardin sorry"'
      ],
      bloomButton: 'Faire fleurir 🌸',
      bloomedToast: 'De nouvelles fleurs lumineuses viennent d\'éclore autour de toi ! 🌸✨',
      closeButton: 'Continuer la balade'
    }
  },

  // Étape 3 : Le Final au pied du Mémorial
  finale: {
    interactLabel: 'Lancer le final ✨',
    missingSouvenirsHint:
      'Tu peux déjà admirer le final, ou explorer les souvenirs restants sur l\'esplanade juste après !',
    badge: '1er JANVIER 2027 · 19 ANS',
    title: 'Joyeux 19e anniversaire, Épiphanie !',
    paragraphs: [
      'En cette nuit du 1er janvier 2027, je te souhaite une année aussi brillante, douce et inspirante que toi.',
      'Merci pour ta créativité, ta bienveillance, nos discussions tardives et chaque sourire que tu apportes autour de toi. Profite pleinement de tes 19 ans : le meilleur ne fait que commencer. Tu as dit que tu n\'as pas beaucoup vu de feux d\'artifice à Ouaga le 31, en voici un que tu pourras ajouter à ta liste (même si ce n\'est pas pareil).',
      'Avec toute mon affection,'
    ],
    signature: '— Alpha ✨',
    replayFireworksBtn: 'Relancer les feux d\'artifice 🎆',
    photoBtn: 'Photo souvenir 📸',
    closeToExploreBtn: 'Continuer à te balader',
    // Dépose optionnellement un fichier public/voice-note.mp3 : le lecteur s'affichera automatiquement
    voiceNoteUrl: './voice-note.mp3',
    voiceNoteLabel: 'Message vocal d\'Alpha 🎙️'
  },

  // Aide rapide (bouton ?)
  help: {
    title: 'Comment te déplacer ?',
    items: [
      'Sur téléphone : utilise le joystick en bas à gauche pour marcher, et fais glisser ton doigt sur l\'écran pour tourner la caméra.',
      'Sur ordinateur : touches ZQSD / WASD ou flèches pour marcher, clic-glisser pour tourner la caméra, et E ou Espace pour interagir.',
      'Approche-toi d\'Alpha ou des cercles lumineux au sol pour afficher le bouton d\'action.'
    ]
  }
} as const;
