// Little synthesised noises. Nothing plays until the visitor turns sound on.
export class Sound {
  private ctx: AudioContext | null = null;
  private on = false;

  set(on: boolean) {
    this.on = on;
    if (on) {
      this.ctx ??= new AudioContext();
      void this.ctx.resume();
    }
  }

  play(name: "pop" | "boing" | "gulp") {
    const ctx = this.ctx;
    if (!this.on || !ctx) return;
    const [from, to, long, type, loud] = (
      { pop: [520, 980, 0.09, "sine", 0.16], boing: [210, 95, 0.3, "triangle", 0.2], gulp: [330, 110, 0.2, "sine", 0.18] } as const
    )[name];
    const t = ctx.currentTime, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + long);
    gain.gain.setValueAtTime(loud, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + long);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + long + 0.02);
  }

  dispose() {
    void this.ctx?.close();
  }
}
