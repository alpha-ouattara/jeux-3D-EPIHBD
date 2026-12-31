import { CONTENT } from '../content';

export function showAlphaDialogueModal(
  root: HTMLElement,
  onAcceptFlowers: () => void,
  onClose: () => void
): void {
  const { alphaDialogue } = CONTENT;

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="glass-card dialogue-card">
        <div class="dialogue-header">
          <div class="avatar-chip">A</div>
          <div>
            <div class="eyebrow">${alphaDialogue.badge}</div>
            <h2 class="serif-title-sm">${alphaDialogue.speaker}</h2>
          </div>
        </div>

        <div class="dialogue-body">
          ${alphaDialogue.paragraphs.map((p) => `<p>${p}</p>`).join('')}
        </div>

        <div class="modal-actions">
          <button id="btn-accept-flowers" class="btn-gold">${alphaDialogue.acceptButton}</button>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#btn-accept-flowers')?.addEventListener('click', () => {
    root.innerHTML = '';
    onAcceptFlowers();
    onClose();
  });
}
