import { CONTENT } from '../content';

/**
 * Souvenir 2 : Kiosque « Alloco & Pharmacie Épiphanitamol »
 */
export function showAllocoModal(root: HTMLElement, onClose: () => void): void {
  const data = CONTENT.souvenirs.alloco;

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="glass-card souvenir-card">
        <div class="eyebrow">SOUVENIR 2 · ${data.rxHeader}</div>
        <h2 class="serif-title-sm">${data.title}</h2>

        <div class="rx-box">
          <div class="rx-title">💊 ${data.drugName}</div>
          <p>${data.dosage}</p>
          <p class="rx-note">${data.effects}</p>
        </div>

        <div class="vip-ticket">
          <div class="vip-title">${data.vipTitle}</div>
          <p>${data.vipText}</p>
          <div class="vip-bonus">${data.motoJoke}</div>
        </div>

        <div class="modal-actions">
          <button id="btn-close-alloco" class="btn-gold">${data.closeButton}</button>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#btn-close-alloco')?.addEventListener('click', () => {
    root.innerHTML = '';
    onClose();
  });
}

/**
 * Souvenir 3 : Le Jardin Créatif — « Plantes & WATE CRÉATIONS »
 * avec bouton « Faire fleurir » qui fait pousser des fleurs 3D en temps réel !
 */
export function showGardenModal(
  root: HTMLElement,
  onBloom: () => void,
  onClose: () => void
): void {
  const data = CONTENT.souvenirs.garden;

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="glass-card souvenir-card">
        <div class="eyebrow">SOUVENIR 3 · ${data.badge}</div>
        <h2 class="serif-title-sm">${data.title}</h2>

        <div class="dialogue-body">
          ${data.paragraphs.map((p) => `<p>${p}</p>`).join('')}
        </div>

        <div id="garden-bloom-status" class="garden-bloom-status"></div>

        <div class="modal-actions split">
          <button id="btn-bloom" class="btn-coral">${data.bloomButton}</button>
          <button id="btn-close-garden" class="btn-gold">${data.closeButton}</button>
        </div>
      </div>
    </div>
  `;

  const statusEl = root.querySelector<HTMLElement>('#garden-bloom-status')!;
  const bloomBtn = root.querySelector<HTMLButtonElement>('#btn-bloom')!;

  bloomBtn.addEventListener('click', () => {
    onBloom();
    statusEl.textContent = '✨ De nouvelles fleurs lumineuses viennent d\'éclore dans la scène 3D !';
    bloomBtn.textContent = 'Faire encore fleurir 🌸';
  });

  root.querySelector('#btn-close-garden')?.addEventListener('click', () => {
    root.innerHTML = '';
    onClose();
  });
}

/** Modale d'aide rapide (bouton ?) */
export function showHelpModal(root: HTMLElement, onClose: () => void): void {
  const { help } = CONTENT;

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="glass-card help-card">
        <div class="eyebrow">GUIDE RAPIDE</div>
        <h2 class="serif-title-sm">${help.title}</h2>
        <ul class="help-list">
          ${help.items.map((item) => `<li>${item}</li>`).join('')}
        </ul>
        <div class="modal-actions">
          <button id="btn-close-help" class="btn-gold">Compris ✨</button>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#btn-close-help')?.addEventListener('click', () => {
    root.innerHTML = '';
    onClose();
  });
}
