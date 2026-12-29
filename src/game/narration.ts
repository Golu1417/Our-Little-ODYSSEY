// Browser-supported emotional Text-to-Speech Narration Manager (safe, user-gesture gated!)
export class NarrationEngine {
  private enabled = true;
  private volume = 0.85;
  private unlocked = false;

  public unlock(): void {
    this.unlocked = true;
  }

  public setEnabled(v: boolean): void {
    this.enabled = v;
    if (!v) this.stop();
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
  }

  public speak(text: string): void {
    if (!this.enabled || !this.unlocked || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const cleaned = text.replace(/\[.*?\]/g, '').replace(/[❤️✨🎁∞★✦◇]/g, '').trim();
      if (!cleaned) return;
      const u = new SpeechSynthesisUtterance(cleaned);
      u.rate = 0.88;
      u.pitch = 0.96;
      u.volume = this.volume;

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /en-IN|en-GB|en-US/i.test(v.lang) && /natural|neural|google|aria|samantha|daniel|rishi/i.test(v.name)) ??
        voices.find((v) => /en/i.test(v.lang));
      if (preferred) u.voice = preferred;

      window.speechSynthesis.speak(u);
    } catch {
      // Speech synthesis gracefully skipped if blocked
    }
  }

  public stop(): void {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
  }
}
