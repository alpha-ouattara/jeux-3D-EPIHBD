/**
 * ============================================================
 *  CONFIGURATION DU MUSÉE ROMANTIQUE 3D — PERSONNALISATION
 * ============================================================
 *  Modifie simplement les textes, prénoms, photos et la lettre
 *  ci-dessous. Dépose tes photos dans le dossier "photos/" et
 *  ta musique (optionnelle) dans "audio/music.mp3".
 */

window.MUSEUM_CONFIG = {
  // Titre de la page (onglet du navigateur)
  pageTitle: "Joyeux Anniversaire ❤️ — Notre Musée",

  // Écran d'accueil (avant d'entrer)
  intro: {
    badge: "CORRESPONDANCE PRIVÉE · N° 01",
    title: "Joyeux Anniversaire",
    subtitle: "Ouvre quand tu es seule…",
    buttonText: "Entrer dans notre musée",
    hint: "Monte le son pour profiter pleinement de la surprise"
  },

  // Audio : dépose ton fichier MP3 dans audio/music.mp3
  // Si le fichier n'existe pas, une douce mélodie au piano est jouée automatiquement.
  audio: {
    src: "audio/music.mp3",
    volume: 0.65
  },

  // Acte 1 : La scène du bouquet de roses
  bouquetSubtitles: [
    "J'ai quelque chose pour toi...",
    "Rien que pour toi.",
    "Pour toi, pour toujours. ♡"
  ],

  // Acte 2 : Les 6 tableaux de la galerie (dépose photo1.jpg ... photo6.jpg dans le dossier photos/)
  // Tu peux utiliser .jpg, .jpeg, .png ou .webp (pense juste à adapter le nom ici)
  memories: [
    {
      image: "photos/photo1.jpg",
      side: "left",
      title: "Là où tout a commencé",
      caption: "Je ne savais pas encore que ce moment allait changer ma vie pour toujours.",
      placeholderTheme: ["#d98a9c", "#6e2539"]
    },
    {
      image: "photos/photo2.jpg",
      side: "right",
      title: "Ton sourire",
      caption: "Ma vue préférée au monde, peu importe l'endroit ou le moment.",
      placeholderTheme: ["#c77d6b", "#5c2230"]
    },
    {
      image: "photos/photo3.jpg",
      side: "left",
      title: "Complices de toujours",
      caption: "Chaque petite aventure devient une histoire inoubliable quand je suis avec toi.",
      placeholderTheme: ["#b87b9e", "#461b33"]
    },
    {
      image: "photos/photo4.jpg",
      side: "right",
      title: "Nos fous rires",
      caption: "Ces instants simples où le temps s'arrête et où rien d'autre ne compte.",
      placeholderTheme: ["#d49a73", "#592822"]
    },
    {
      image: "photos/photo5.jpg",
      side: "left",
      title: "Mon refuge",
      caption: "Avec toi, même les jours ordinaires ressemblent à un souvenir précieux.",
      placeholderTheme: ["#9e6f8c", "#3d182b"]
    },
    {
      image: "photos/photo6.jpg",
      side: "right",
      title: "Un nouveau chapitre",
      caption: "Joyeux anniversaire à la personne qui illumine chacune de mes journées.",
      placeholderTheme: ["#cf7a8a", "#521a2a"]
    }
  ],

  // Acte 3 : La salle aux bougies & l'écran "Est-ce que tu m'aimes ?"
  questionScreen: {
    initialQuestion: "Est-ce que tu m'aimes ? ❤️",
    yesLabel: "OUI",
    noLabel: "NON",
    noResponses: [
      "Attends... tu es sûre ? 🤨",
      "Non, ce n'est pas la bonne réponse...",
      "Sois sérieuse deux secondes...",
      "Ok là tu joues avec mes nerfs...",
      "Dernière chance..."
    ],
    yesTitle: "Je t'aime encore plus ! ♡",
    yesSubtitle: "Le meilleur choix de tous les temps, pour toujours.",
    continueLabel: "CONTINUER",
    podiumLabel: "Une lettre pour toi"
  },

  // Acte 4 : La lettre finale
  letter: {
    archiveHeader: "L'ARCHIVE DE NOUS",
    correspondenceMeta: "CORRESPONDANCE PRIVÉE · N° 01",
    eyebrow: "UN PETIT MORCEAU D'ÉTERNITÉ",
    title: "À ma personne préférée.",
    salutation: "Mon amour,",
    paragraphs: [
      "Si je ne pouvais garder qu'une seule chose de ce monde, ce serait le bonheur d'être à tes côtés. Les petits fous rires, les moments calmes, et cette façon qu'a une journée ordinaire de devenir un souvenir précieux dès que tu es là.",
      "Ce musée n'est pas juste une collection de photos. C'est un rappel de tout ce que j'admire chez toi, de chaque instant qui nous a rapprochés, et de tout ce que j'ai encore hâte de vivre avec toi.",
      "En ce jour si spécial, je te souhaite tout le bonheur que tu mérites — et bien plus encore. Peu importe où la vie nous mènera, j'espère qu'on ne cessera jamais de se choisir l'un l'autre.",
      "Dans toutes les vies, je retrouverais toujours mon chemin jusqu'à toi."
    ],
    signature: "Pour toujours, moi ♡"
  }
};
