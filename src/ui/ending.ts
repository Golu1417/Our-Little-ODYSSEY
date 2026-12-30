import type { FinalGift, FinalLetter, MemoryItem } from '../types';
import { loadGiftMedia } from '../game/storage';

export interface EndingContext {
  overlay: HTMLElement;
  wrap: HTMLElement;
  curtain: HTMLElement;
  memories: MemoryItem[];
  letter: FinalLetter;
  gift: FinalGift;
  setEngineMode: (mode: 'proposal-cine' | 'finale-walk' | 'finale-meet' | 'ending') => void;
  setSoftMusic: () => void;
  narrate: (text: string) => void;
  playChime: (pitch?: number) => void;
  playFirework: () => void;
  playFanfare: () => void;
  onJourneyCompleted: () => void;
  onReliveJourney: () => void;
  onExitStory: () => void;
  onEditFinale: () => void;
}

export class EndingDirector {
  private ctx: EndingContext;
  private timers: number[] = [];
  private confettiRaf = 0;
  private active = false;

  constructor(ctx: EndingContext) {
    this.ctx = ctx;
  }

  public stop(): void {
    this.active = false;
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];
    if (this.confettiRaf) cancelAnimationFrame(this.confettiRaf);
    this.confettiRaf = 0;
    this.ctx.overlay.classList.remove('visible');
    this.ctx.overlay.classList.add('hidden');
    this.ctx.curtain.classList.remove('black');
    this.ctx.wrap.innerHTML = '';
  }

  private later(ms: number, fn: () => void): void {
    const id = window.setTimeout(() => {
      if (this.active) fn();
    }, ms);
    this.timers.push(id);
  }

  public async start(): Promise<void> {
    this.stop();
    this.active = true;
    this.ctx.overlay.classList.remove('hidden');
    window.setTimeout(() => this.ctx.overlay.classList.add('visible'), 40);
    this.ctx.playFanfare();
    this.runProposalSequence();
  }

  // Scenes 1–3 with smooth 6-angle romantic movie camera sequence!
  private runProposalSequence(): void {
    this.ctx.setSoftMusic();
    this.ctx.setEngineMode('proposal-cine');

    const caption = (eyebrow: string, line: string, btnText: string, onNext: () => void) => {
      this.ctx.wrap.innerHTML = `
        <div class="scene-minimal-caption">
          <p class="ending-eyebrow">${eyebrow}</p>
          <p class="scene-poetic">${line}</p>
          <button id="btn-cine-next" class="btn btn-ghost btn-sm" type="button">${btnText}</button>
        </div>
      `;
      this.ctx.wrap.querySelector('#btn-cine-next')?.addEventListener('click', () => {
        this.timers.forEach((t) => window.clearTimeout(t));
        this.timers = [];
        onNext();
      });
    };

    const msg1 = 'After every little journey, every laugh, every memory... we finally arrive at forever.';
    const msg2 = 'Out of all the places in this universe, my favourite place will always be beside you.';

    caption('Scene 1 • The Final Arrival', msg1, 'Skip to Letter →', () => this.runLetterScene());
    this.ctx.narrate(msg1);

    this.later(3800, () => {
      this.ctx.playChime(659.25);
      caption('Scene 2 • The Proposal', msg2, 'Continue →', () => this.runLetterScene());
      this.ctx.narrate(msg2);
    });

    this.later(24500, () => {
      this.ctx.playFirework();
      this.ctx.playFanfare();
      caption('Scene 3 • Forever Hug', 'She said yes — two hearts beneath a sky of stars.', 'Read Final Letter →', () => this.runLetterScene());
    });

    this.later(31500, () => this.runLetterScene());
  }

  private runLetterScene(): void {
    this.ctx.setEngineMode('ending');
    const fullText = this.ctx.letter.body;
    this.ctx.narrate(fullText);

    this.ctx.wrap.innerHTML = `
      <div class="scene-card ending-content">
        <p class="ending-eyebrow">A Personal Letter For Naina</p>
        <div class="ending-letter-card">
          <p class="ending-letter-salutation">${this.esc(this.ctx.letter.salutation)}</p>
          <div id="typewriter-body" class="ending-letter-body handwritten-reveal"></div>
          <p id="letter-sign-out" class="ending-letter-sign hidden">${this.esc(this.ctx.letter.signature)}</p>
        </div>
        <div class="ending-actions">
          <button id="btn-edit-letter-live" class="btn btn-ghost btn-sm" type="button">Edit Message</button>
          <button id="btn-open-gift" class="btn btn-primary btn-glow" type="button">Open Your Surprise Gift 🎁</button>
        </div>
      </div>
    `;

    const bodyEl = this.ctx.wrap.querySelector('#typewriter-body')!;
    const signEl = this.ctx.wrap.querySelector('#letter-sign-out')!;
    let idx = 0;
    const step = () => {
      if (!this.active) return;
      idx += 3;
      bodyEl.textContent = fullText.slice(0, idx);
      if (idx < fullText.length) this.later(24, step);
      else signEl.classList.remove('hidden');
    };
    step();

    this.ctx.wrap.querySelector('#btn-edit-letter-live')?.addEventListener('click', () => this.ctx.onEditFinale());
    this.ctx.wrap.querySelector('#btn-open-gift')?.addEventListener('click', () => {
      this.timers.forEach((t) => window.clearTimeout(t));
      this.timers = [];
      void this.runGiftScene();
    });
  }

  private async runGiftScene(): Promise<void> {
    const giftPhoto = this.ctx.gift.hasPhoto ? await loadGiftMedia('photo') : null;
    const giftMedia = this.ctx.gift.hasMedia ? await loadGiftMedia('media') : null;

    this.ctx.wrap.innerHTML = `
      <div class="scene-card ending-content">
        <p class="ending-eyebrow">The Final Surprise</p>
        <div id="gift-closed" class="gift-box-stage">
          <button id="btn-unwrap-gift" class="gift-box-btn" type="button">
            <span class="big-gift-icon">🎁</span>
            <span class="gift-tap-label">Tap to Unwrap Your Surprise Gift</span>
          </button>
        </div>
        <div id="gift-opened" class="gift-opened-card hidden">
          <h2 class="modal-title">${this.esc(this.ctx.gift.title)}</h2>
          <p class="gift-date-pill">${this.esc(this.ctx.gift.specialDate)}</p>
          ${giftPhoto ? `<img class="gift-photo cine-grade" src="${giftPhoto}" alt="Your surprise gift" />` : ''}
          <p class="gift-message">${this.formatRichText(this.ctx.gift.message)}</p>
          ${
            giftMedia && this.ctx.gift.mediaType === 'audio'
              ? `<audio class="gift-media" controls src="${giftMedia}"></audio>`
              : giftMedia && this.ctx.gift.mediaType === 'video'
                ? `<video class="gift-media" controls playsinline src="${giftMedia}"></video>`
                : ''
          }
          <div class="ending-actions">
            <button id="btn-edit-gift" class="btn btn-ghost btn-sm" type="button">Customize Gift</button>
            <button id="btn-to-celebration" class="btn btn-primary btn-glow" type="button">Celebrate Our Forever ❤️</button>
          </div>
        </div>
      </div>
    `;

    this.ctx.wrap.querySelector('#btn-unwrap-gift')?.addEventListener('click', () => {
      this.ctx.playFanfare();
      this.ctx.playFirework();
      this.ctx.wrap.querySelector('#gift-closed')?.classList.add('hidden');
      this.ctx.wrap.querySelector('#gift-opened')?.classList.remove('hidden');
    });
    this.ctx.wrap.querySelector('#btn-edit-gift')?.addEventListener('click', () => this.ctx.onEditFinale());
    this.ctx.wrap.querySelector('#btn-to-celebration')?.addEventListener('click', () => this.runCelebration());
  }

  // Final Completion Celebration — golden confetti, fireworks, floating hearts & exact completion message!
  private runCelebration(): void {
    this.ctx.onJourneyCompleted();
    this.ctx.playFanfare();
    this.ctx.playFirework();
    this.later(950, () => this.ctx.playFirework());
    this.later(1950, () => this.ctx.playFirework());
    this.later(3100, () => this.ctx.playFirework());

    this.ctx.wrap.innerHTML = `
      <canvas id="confetti-canvas" class="confetti-canvas" aria-hidden="true"></canvas>
      <div class="scene-card ending-content final-screen-card celebration-card">
        <p class="ending-eyebrow">OUR 2026 ATLAS &mdash; COMPLETE</p>
        <h2 class="poem-title" style="margin-top:6px">AND JUST LIKE THAT...<br />WE CREATED OUR OWN FOREVER. ❤️</h2>
        <p class="poem-line spacer" style="font-size:19px">I LOVE YOU, NAINA. ❤️</p>
        <div class="ending-actions">
          <button id="btn-relive-journey" class="btn btn-primary btn-glow" type="button">Relive Our Journey</button>
          <button id="btn-exit-story" class="btn btn-secondary" type="button">Exit Our Story</button>
        </div>
      </div>
    `;

    this.startConfetti();
    this.ctx.wrap.querySelector('#btn-relive-journey')?.addEventListener('click', () => this.ctx.onReliveJourney());
    this.ctx.wrap.querySelector('#btn-exit-story')?.addEventListener('click', () => this.ctx.onExitStory());
  }

  private startConfetti(): void {
    const canvas = this.ctx.wrap.querySelector<HTMLCanvasElement>('#confetti-canvas');
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const c = canvas.getContext('2d');
    if (!c) return;
    const colors = ['#ffd97a', '#f5c2b8', '#ffffff', '#e8a8be', '#cbb8f5'];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      s: 4 + Math.random() * 7,
      vy: 1.6 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 1.6,
      rot: Math.random() * Math.PI * 2,
      col: colors[Math.floor(Math.random() * colors.length)],
    }));

    const tick = () => {
      if (!this.active) return;
      c.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += 0.05;
        if (p.y > canvas.height + 16) {
          p.y = -12;
          p.x = Math.random() * canvas.width;
        }
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillStyle = p.col;
        c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s * 0.55);
        c.restore();
      });
      this.confettiRaf = requestAnimationFrame(tick);
    };
    tick();
  }

  private formatRichText(s: string): string {
    const escaped = this.esc(s);
    return escaped
      .replace(/^# (.+)$/gm, '<strong style="font-size:1.18em;display:block;margin-bottom:6px;color:#ffdca8">$1</strong>')
      .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#ffe4cf">$1</strong>');
  }

  private esc(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
