import { CONTENT } from '../content';

export interface FinaleModalOptions {
  missingSouvenirs: number;
  onReplayFireworks: () => void;
  onTakePhoto: () => void;
  onClose: () => void;
}

/**
 * Vérifie proprement si public/voice-note.mp3 existe réellement
 * (en évitant les faux positifs HTML de Vite).
 */
async function checkVoiceNoteExists(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const ct = res.headers.get('content-type') || '';
    return ct.includes('audio') || ct.includes('octet-stream');
  } catch {
    return false;
  }
}

/**
 * Étape 3 : Carte d'anniversaire finale (19 ans — 1er janvier 2027)
 * avec relance des feux d'artifice, capture photo PNG et lecteur vocal optionnel.
 */
export async function showFinaleModal(
  root: HTMLElement,
  opts: FinaleModalOptions
): Promise<void> {
  const f = CONTENT.finale;
  const hasVoiceNote = await checkVoiceNoteExists(f.voiceNoteUrl);

  const missingNoteHtml =
    opts.missingSouvenirs > 0
      ? `<div class="finale-reminder">✨ ${f.missingSouvenirsHint}</div>`
      : '';

  const voicePlayerHtml = hasVoiceNote
    ? `
      <div class="voice-box">
        <div class="voice-label">${f.voiceNoteLabel}</div>
        <audio controls preload="metadata" src="${f.voiceNoteUrl}"></audio>
      </div>
    `
    : '';

  root.innerHTML = `
    <div class="modal-backdrop finale-backdrop">
      <div class="glass-card finale-card">
        <div class="eyebrow">${f.badge}</div>
        <h2 class="serif-title">${f.title}</h2>

        <div class="dialogue-body">
          ${f.paragraphs.map((p) => `<p>${p}</p>`).join('')}
        </div>

        <div class="finale-signature">${f.signature}</div>

        ${voicePlayerHtml}
        ${missingNoteHtml}

        <div class="finale-actions">
          <button id="btn-replay-fw" class="btn-coral">${f.replayFireworksBtn}</button>
          <button id="btn-take-photo" class="btn-gold">${f.photoBtn}</button>
          <button id="btn-close-finale" class="btn-ghost-sm">${f.closeToExploreBtn}</button>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#btn-replay-fw')?.addEventListener('click', () => {
    opts.onReplayFireworks();
  });

  root.querySelector('#btn-take-photo')?.addEventListener('click', () => {
    opts.onTakePhoto();
  });

  root.querySelector('#btn-close-finale')?.addEventListener('click', () => {
    root.innerHTML = '';
    opts.onClose();
  });
}
