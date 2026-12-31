import * as THREE from 'three';
import './style.css';
import { CONTENT } from './content';
import { SoundEngine } from './audio/soundEngine';
import { createSceneSetup } from './scene/setup';
import { createMemorial } from './scene/memorial';
import { createEnvironment } from './scene/environment';
import { createCharactersSystem } from './scene/characters';
import { createFireworksSystem } from './scene/fireworks';
import { createInteractionsManager, type InteractionSpot } from './scene/interactions';
import { PlayerController } from './controls/playerController';
import { showIntroModal } from './ui/introModal';
import { showAlphaDialogueModal } from './ui/dialogueModal';
import { showChessModal } from './ui/chessGame';
import { showAllocoModal, showGardenModal, showHelpModal } from './ui/souvenirModals';
import { showFinaleModal } from './ui/finaleModal';

// ============================================================================
// 1. INITIALISATION DU MONDE 3D & DES SYSTÈMES
// ============================================================================
const canvasRoot = document.getElementById('canvas-root')!;
const modalRoot = document.getElementById('modal-root')!;
const hudEl = document.getElementById('hud')!;
const hudObjectiveText = document.getElementById('hud-objective-text')!;
const hudCounter = document.getElementById('hud-counter')!;
const soundBtn = document.getElementById('btn-sound') as HTMLButtonElement;
const helpBtn = document.getElementById('btn-help') as HTMLButtonElement;
const joystickZone = document.getElementById('joystick-zone')!;
const joystickBase = document.getElementById('joystick-base')!;
const joystickKnob = document.getElementById('joystick-knob')!;
const interactBtn = document.getElementById('interact-btn') as HTMLButtonElement;
const interactIcon = document.getElementById('interact-icon')!;
const interactText = document.getElementById('interact-text')!;
const toastEl = document.getElementById('toast')!;

const sound = new SoundEngine();
const setup = createSceneSetup(canvasRoot);
const memorial = createMemorial(setup.scene);
const env = createEnvironment(setup.scene);
const allColliders = [...env.colliders, ...memorial.colliders];
const characters = createCharactersSystem(setup.scene, allColliders);
const fireworks = createFireworksSystem(setup.scene, sound);

const interactions = createInteractionsManager(
  setup.scene,
  {
    alpha: new THREE.Vector3(0, 0, 14.0),
    chess: env.zones.chess,
    alloco: env.zones.alloco,
    garden: env.zones.garden,
    memorial: env.zones.memorial
  },
  {
    alpha: { label: 'Parler à Alpha', icon: '💐' },
    chess: { label: CONTENT.souvenirs.chess.label, icon: '♟️' },
    alloco: { label: CONTENT.souvenirs.alloco.label, icon: '🍽️' },
    garden: { label: CONTENT.souvenirs.garden.label, icon: '🌸' },
    memorial: { label: CONTENT.finale.interactLabel, icon: '🎆' }
  }
);

// Activer le halo doré sur Alpha dès le début (Étape 1)
interactions.setSpotActive('alpha', true);

// ============================================================================
// 2. ÉTAT DU SCÉNARIO (5 ÉTAPES)
// ============================================================================
type AppMode = 'intro' | 'explore' | 'modal' | 'finaleCinematic';

let mode: AppMode = 'intro';
let finaleTriggered = false;
let finaleStartTime = 0;
let activeSpot: InteractionSpot | null = null;
const discoveredSouvenirs = new Set<'chess' | 'alloco' | 'garden'>();
let toastTimeout: number | null = null;

function showToast(message: string, duration = 4200): void {
  if (toastTimeout !== null) clearTimeout(toastTimeout);
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  toastTimeout = window.setTimeout(() => {
    toastEl.classList.add('hidden');
  }, duration);
}

function updateHudObjective(): void {
  if (!characters.hasBouquet()) {
    hudObjectiveText.textContent = CONTENT.objectives.meetAlpha;
    hudCounter.classList.add('hidden');
    return;
  }

  hudCounter.classList.remove('hidden');
  hudCounter.textContent = `${discoveredSouvenirs.size}/3 souvenirs`;

  if (finaleTriggered) {
    hudObjectiveText.textContent = CONTENT.objectives.finaleDone;
  } else if (!discoveredSouvenirs.has('chess')) {
    hudObjectiveText.textContent = CONTENT.objectives.followAlphaTo('Banc d\'Échecs', 1, 3);
  } else if (!discoveredSouvenirs.has('alloco')) {
    hudObjectiveText.textContent = CONTENT.objectives.followAlphaTo('Kiosque Alloco', 2, 3);
  } else if (!discoveredSouvenirs.has('garden')) {
    hudObjectiveText.textContent = CONTENT.objectives.followAlphaTo('Jardin WATE CRÉATIONS', 3, 3);
  } else {
    hudObjectiveText.textContent = CONTENT.objectives.goToMemorial;
  }
}

function advanceGuidedTour(): void {
  if (!discoveredSouvenirs.has('chess')) {
    interactions.setSpotActive('chess', true);
    characters.setAlphaGuideTarget(env.zones.chess);
  } else if (!discoveredSouvenirs.has('alloco')) {
    interactions.setSpotActive('alloco', true);
    characters.setAlphaGuideTarget(env.zones.alloco);
    showToast(CONTENT.guideTransitions.toAlloco, 5200);
  } else if (!discoveredSouvenirs.has('garden')) {
    interactions.setSpotActive('garden', true);
    characters.setAlphaGuideTarget(env.zones.garden);
    showToast(CONTENT.guideTransitions.toGarden, 5200);
  } else {
    interactions.setSpotActive('memorial', true);
    characters.setAlphaGuideTarget(env.zones.memorial);
    showToast(CONTENT.guideTransitions.toMemorial, 5500);
  }
  updateHudObjective();
}

function markSouvenirDiscovered(id: 'chess' | 'alloco' | 'garden'): void {
  if (!discoveredSouvenirs.has(id)) {
    discoveredSouvenirs.add(id);
    interactions.setSpotCompleted(id, true);
    updateHudObjective();
  }
}

function setExploreMode(): void {
  mode = 'explore';
  controller.setEnabled(true);
  hudEl.classList.remove('hidden');
  joystickZone.classList.remove('hidden');
}

function setModalMode(): void {
  mode = 'modal';
  controller.setEnabled(false);
  velocity.set(0, 0);
  interactBtn.classList.add('hidden');
}

// ============================================================================
// 3. INTERACTIONS CONTEXTUELLES
// ============================================================================
function captureSouvenirPhoto(): void {
  // Forcer un rendu propre avant la capture PNG
  setup.render();
  const dataUrl = setup.renderer.domElement.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = 'souvenir-memorial-epiphanie-19ans.png';
  link.href = dataUrl;
  link.click();
  sound.playChime(783.99);
  showToast('Photo souvenir enregistrée 📸✨', 3000);
}

function triggerInteraction(spot: InteractionSpot): void {
  sound.playChime();

  if (spot.id === 'alpha') {
    setModalMode();
    showAlphaDialogueModal(
      modalRoot,
      () => {
        characters.transferBouquetToEpiphanie();
        sound.playBloom();
        interactions.setSpotActive('alpha', false);
        advanceGuidedTour();
        showToast(CONTENT.alphaDialogue.followUpToast, 5200);
      },
      () => {
        setExploreMode();
      }
    );
    return;
  }

  if (spot.id === 'chess') {
    const wasNew = !discoveredSouvenirs.has('chess');
    setModalMode();
    showChessModal(
      modalRoot,
      discoveredSouvenirs.has('chess'),
      () => {
        sound.playBloom();
        markSouvenirDiscovered('chess');
      },
      () => {
        setExploreMode();
        if (wasNew && discoveredSouvenirs.has('chess')) {
          advanceGuidedTour();
        }
      }
    );
    return;
  }

  if (spot.id === 'alloco') {
    const wasNew = !discoveredSouvenirs.has('alloco');
    setModalMode();
    markSouvenirDiscovered('alloco');
    showAllocoModal(modalRoot, () => {
      setExploreMode();
      if (wasNew) {
        advanceGuidedTour();
      }
    });
    return;
  }

  if (spot.id === 'garden') {
    const wasNew = !discoveredSouvenirs.has('garden');
    setModalMode();
    markSouvenirDiscovered('garden');
    showGardenModal(
      modalRoot,
      () => {
        env.growGardenFlowers(characters.epiphanie.root.position);
        sound.playBloom();
        showToast(CONTENT.souvenirs.garden.bloomedToast, 3400);
      },
      () => {
        setExploreMode();
        if (wasNew) {
          advanceGuidedTour();
        }
      }
    );
    return;
  }

  if (spot.id === 'memorial') {
    startFinaleSequence();
  }
}

function startFinaleSequence(): void {
  finaleTriggered = true;
  characters.setAlphaGuideTarget(null);
  mode = 'finaleCinematic';
  finaleStartTime = performance.now();
  velocity.set(0, 0);
  controller.setEnabled(false);
  interactBtn.classList.add('hidden');
  joystickZone.classList.add('hidden');
  updateHudObjective();

  // Placer Épiphanie et Alpha côte à côte face au Mémorial
  characters.epiphanie.root.position.set(-0.75, 0, -8.4);
  characters.epiphanie.root.rotation.y = Math.PI;
  characters.alpha.root.position.set(0.75, 0, -8.4);
  characters.alpha.root.rotation.y = Math.PI;

  fireworks.launchSalvo(10);

  // Afficher la carte finale après 2.6 s de spectacle pyrotechnique
  window.setTimeout(() => {
    const missing = 3 - discoveredSouvenirs.size;
    void showFinaleModal(modalRoot, {
      missingSouvenirs: missing,
      onReplayFireworks: () => {
        fireworks.launchSalvo(9);
      },
      onTakePhoto: () => {
        // Masquer brièvement la modale pour capturer le monument + feux d'artifice
        const backdrop = modalRoot.querySelector<HTMLElement>('.modal-backdrop');
        if (backdrop) backdrop.style.visibility = 'hidden';
        requestAnimationFrame(() => {
          captureSouvenirPhoto();
          if (backdrop) backdrop.style.visibility = 'visible';
        });
      },
      onClose: () => {
        setExploreMode();
      }
    });
  }, 2600);
}

// ============================================================================
// 4. CONTRÔLEUR JOUEUR & BOUTONS HUD
// ============================================================================
const controller = new PlayerController({
  domElement: setup.renderer.domElement,
  joystickZone,
  joystickBase,
  joystickKnob,
  onInteractKey: () => {
    if (mode === 'explore' && activeSpot) {
      triggerInteraction(activeSpot);
    }
  }
});

interactBtn.addEventListener('click', () => {
  if (mode === 'explore' && activeSpot) {
    triggerInteraction(activeSpot);
  }
});

soundBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  soundBtn.textContent = muted ? '🔇' : '🔊';
});

helpBtn.addEventListener('click', () => {
  if (mode !== 'explore') return;
  setModalMode();
  showHelpModal(modalRoot, () => {
    setExploreMode();
  });
});

// Étape 0 : Afficher l'écran d'invitation officielle au lancement
showIntroModal(modalRoot, {
  onUnlock: (soundEnabled) => {
    sound.initAndStart(!soundEnabled);
    soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
    if (soundEnabled) sound.playChime(523.25);
    updateHudObjective();
    setExploreMode();
    showToast('Bienvenue au Mémorial Thomas Sankara ! Avance vers Alpha devant toi ✨', 4600);
  }
});

// ============================================================================
// 5. BOUCLE PRINCIPALE 60 FPS
// ============================================================================
const clock = new THREE.Clock();
const moveSpeed = 3.7;
const velocity = new THREE.Vector2(); // inertie : départs et arrêts progressifs
let stepDistance = 0;

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, t);
}

function animate(): void {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  setup.updateAtmosphere(elapsed);
  memorial.update(elapsed);
  env.update(dt, elapsed);
  interactions.update(elapsed);
  fireworks.update(dt);

  if (mode === 'intro') {
    // Rotation lente et majestueuse autour du Mémorial pendant l'écran d'accueil
    const angle = elapsed * 0.12;
    setup.camera.position.set(
      Math.sin(angle) * 21,
      8 + Math.sin(elapsed * 0.25) * 0.8,
      -10 + Math.cos(angle) * 21
    );
    setup.camera.lookAt(0, 4.2, -16);
    characters.update(dt, elapsed, false);
  } else if (mode === 'explore') {
    const move = controller.getMovement();
    const inertia = 1 - Math.exp(-9 * dt);
    velocity.x += (move.moveX * moveSpeed - velocity.x) * inertia;
    velocity.y += (move.moveZ * moveSpeed - velocity.y) * inertia;
    const pos = characters.epiphanie.root.position;
    const beforeX = pos.x;
    const beforeZ = pos.z;
    const isMoving = velocity.length() > 0.2;

    if (isMoving) {
      pos.x += velocity.x * dt;
      pos.z += velocity.y * dt;
      // Résolution collisions obstacles + limites d'esplanade
      interactions.resolveCollisions(pos, allColliders);
      characters.epiphanie.root.rotation.y = lerpAngle(
        characters.epiphanie.root.rotation.y,
        Math.atan2(velocity.x, velocity.y),
        dt * 9
      );
    }

    // La marche suit la distance réellement parcourue (pas de pas dans le vide contre un mur)
    const walked = Math.hypot(pos.x - beforeX, pos.z - beforeZ);
    const speedRatio = dt > 0 ? Math.min(1, walked / dt / moveSpeed) : 0;
    stepDistance += walked;
    if (stepDistance > 0.85) {
      stepDistance = 0;
      sound.playStep();
    }

    characters.animateCharacterWalk(characters.epiphanie, speedRatio, elapsed, characters.hasBouquet());
    characters.update(dt, elapsed, isMoving);
    controller.updateFollowCamera(setup.camera, characters.epiphanie.root.position, dt);

    // Détection de proximité pour le bouton contextuel
    const nearest = interactions.findNearestActive(characters.epiphanie.root.position);
    activeSpot = nearest;
    if (nearest) {
      interactIcon.textContent = nearest.icon;
      interactText.textContent = nearest.label;
      interactBtn.classList.remove('hidden');
    } else {
      interactBtn.classList.add('hidden');
    }
  } else if (mode === 'finaleCinematic') {
    // Mouvement cinématique large autour d'Épiphanie, Alpha et du Mémorial sous les feux d'artifice
    const t = (performance.now() - finaleStartTime) / 1000;
    // En portrait, balayage plus étroit pour que les lampadaires ne passent pas devant
    const sweep = Math.sin(t * 0.28) * (setup.camera.aspect < 0.8 ? 0.16 : 0.45);
    const camPos = new THREE.Vector3(
      Math.sin(sweep) * 14,
      5.2 + Math.sin(t * 0.4) * 0.6,
      2.2 + Math.cos(sweep) * 3.5
    );
    setup.camera.position.lerp(camPos, 1 - Math.exp(-2.2 * dt));
    setup.camera.lookAt(0, 5.2, -16);

    characters.animateCharacterWalk(characters.epiphanie, 0, elapsed, characters.hasBouquet());
    characters.animateCharacterWalk(characters.alpha, 0, elapsed, false);
  } else {
    // Mode modal : on garde les personnages vivants en douceur
    characters.animateCharacterWalk(characters.epiphanie, 0, elapsed, characters.hasBouquet());
    characters.update(dt, elapsed, false);
  }

  setup.render(mode === 'intro' ? env.zones.memorial : characters.epiphanie.root.position);
}

animate();
