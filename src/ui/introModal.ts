import { CONTENT } from '../content';

export interface IntroModalCallbacks {
  onUnlock: (soundEnabled: boolean) => void;
}

/**
 * Étape 0 : Écran d'accueil glassmorphic « Invitation officielle »
 * avec mini-verrou 4 chiffres (0101), bouton Passer et option audio.
 */
export function showIntroModal(root: HTMLElement, callbacks: IntroModalCallbacks): void {
  const { intro } = CONTENT;

  root.innerHTML = `
    <div class="modal-backdrop intro-backdrop">
      <div class="glass-card intro-card">
        <div class="eyebrow">${intro.eyebrow}</div>
        <h1 class="serif-title">${intro.subject}</h1>
        <p class="card-subtitle">${intro.subtitle}</p>

        <div class="pin-box">
          <label for="pin-input" class="pin-label">${intro.codeLabel}</label>
          <input
            id="pin-input"
            class="pin-input"
            type="text"
            inputmode="numeric"
            maxlength="4"
            autocomplete="off"
            placeholder="• • • •"
          />
          <div class="pin-hint">${intro.codeHint}</div>
          <div id="pin-error" class="pin-error hidden">${intro.codeError}</div>
        </div>

        <label class="sound-toggle-row">
          <input id="intro-sound-checkbox" type="checkbox" checked />
          <span>🎵 ${intro.soundToggleLabel}</span>
        </label>

        <div class="intro-btn-row">
          <button id="btn-unlock" class="btn-gold">${intro.unlockButton}</button>
          <button id="btn-skip" class="btn-ghost-sm">${intro.skipButton}</button>
        </div>

        <p class="controls-note">${intro.controlsNote}</p>
      </div>
    </div>
  `;

  const pinInput = root.querySelector<HTMLInputElement>('#pin-input')!;
  const pinError = root.querySelector<HTMLElement>('#pin-error')!;
  const soundCheck = root.querySelector<HTMLInputElement>('#intro-sound-checkbox')!;
  const unlockBtn = root.querySelector<HTMLButtonElement>('#btn-unlock')!;
  const skipBtn = root.querySelector<HTMLButtonElement>('#btn-skip')!;

  const proceed = () => {
    const soundEnabled = soundCheck.checked;
    root.innerHTML = '';
    callbacks.onUnlock(soundEnabled);
  };

  const tryUnlock = () => {
    const val = pinInput.value.trim();
    if (val === CONTENT.secretCode) {
      proceed();
    } else {
      pinError.classList.remove('hidden');
      pinInput.classList.remove('shake');
      void pinInput.offsetWidth;
      pinInput.classList.add('shake');
    }
  };

  unlockBtn.addEventListener('click', tryUnlock);
  skipBtn.addEventListener('click', proceed);
  pinInput.addEventListener('keydown', (e) => {
    pinError.classList.add('hidden');
    if (e.key === 'Enter') {
      tryUnlock();
    }
  });
  pinInput.addEventListener('input', () => {
    pinInput.value = pinInput.value.replace(/\D/g, '').slice(0, 4);
    pinError.classList.add('hidden');
    if (pinInput.value === CONTENT.secretCode) {
      unlockBtn.classList.add('pulse-ready');
    } else {
      unlockBtn.classList.remove('pulse-ready');
    }
  });
}
