// Sonido sintetizado con Web Audio: sin archivos que descargar ni licencias.

const MASTER = 0.9;

class Sound {
  private context?: AudioContext;
  private master?: GainNode;
  private rain?: GainNode;
  private noise?: AudioBuffer;
  private ticking?: ReturnType<typeof setInterval>;
  private enabled = true;
  private place: "street" | "shop" = "street";

  /** Hay que llamarlo desde un gesto del jugador. */
  start() {
    if (!this.enabled) return;
    if (!this.context) this.build();
    void this.context!.resume();
    this.ticking ??= setInterval(() => this.tick(), 1000);
  }

  stop() {
    clearInterval(this.ticking);
    this.ticking = undefined;
    void this.context?.suspend();
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  /** Dentro de la tienda, la lluvia llega amortiguada. */
  setPlace(place: "street" | "shop") {
    this.place = place;
    if (this.context) this.rain!.gain.setTargetAtTime(this.rainLevel(), this.context.currentTime, 0.4);
  }

  doorbell() {
    this.ring(1318, 0.12, 0, 1.4);
    this.ring(1046, 0.1, 0.18, 1.6);
  }

  /** Moneda en el mostrador y campanilla de la caja. */
  sale() {
    [2093, 2637, 2349].forEach((pitch, i) => this.ring(pitch, 0.07, i * 0.11, 0.35));
    this.burst(0.08, 0.6, 0.12, 3000);
    this.ring(1760, 0.14, 0.66, 1.8);
    this.ring(2217, 0.08, 0.66, 1.5);
  }

  phone() {
    for (let i = 0; i < 14; i++) this.ring(i % 2 ? 960 : 800, 0.035, i * 0.045, 0.09);
  }

  lightsOff() {
    this.burst(0.18, 0, 0.03, 1800);
    this.ring(110, 0.12, 0.02, 0.5);
  }

  /** Murmullo de Evaristo. Devuelve la función que lo calla. */
  mumble(durationMs: number): () => void {
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let at = 0; at < durationMs - 250; at += 95 + Math.random() * 70) {
      if (Math.random() < 0.14) at += 170;
      timers.push(setTimeout(() => this.syllable(), at));
    }
    return () => timers.forEach(clearTimeout);
  }

  private rainLevel() {
    return this.place === "street" ? 0.3 : 0.12;
  }

  private get running() {
    return this.enabled && this.context?.state === "running" ? this.context : null;
  }

  private build() {
    const context = (this.context = new AudioContext());
    this.master = context.createGain();
    this.master.gain.value = MASTER;
    this.master.connect(context.destination);

    this.noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    const source = context.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1100;
    this.rain = context.createGain();
    this.rain.gain.value = this.rainLevel();
    source.connect(filter).connect(this.rain).connect(this.master);
    source.start();

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void context.suspend();
      else if (this.enabled && this.ticking) void context.resume();
    });
  }

  private envelope(context: AudioContext, level: number, at: number, length: number) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    gain.connect(this.master!);
    return gain;
  }

  private ring(pitch: number, level: number, delay: number, length: number) {
    const context = this.running;
    if (!context) return;
    const at = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.frequency.value = pitch;
    oscillator.connect(this.envelope(context, level, at, length));
    oscillator.start(at);
    oscillator.stop(at + length);
  }

  private burst(level: number, delay: number, length: number, pitch: number) {
    const context = this.running;
    if (!context) return;
    const at = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = this.noise!;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = pitch;
    source.connect(filter).connect(this.envelope(context, level, at, length));
    source.start(at, Math.random() * 2, length);
  }

  private tick() {
    if (this.place === "shop") this.burst(0.035, 0, 0.03, 2600);
  }

  private syllable() {
    const context = this.running;
    if (!context) return;
    const at = context.currentTime;
    const oscillator = context.createOscillator();
    oscillator.type = "sawtooth";
    const pitch = 92 + Math.random() * 34;
    oscillator.frequency.setValueAtTime(pitch, at);
    oscillator.frequency.linearRampToValueAtTime(pitch * 0.88, at + 0.1);
    const mouth = context.createBiquadFilter();
    mouth.type = "bandpass";
    mouth.frequency.value = 380 + Math.random() * 420;
    mouth.Q.value = 2.5;
    oscillator.connect(mouth).connect(this.envelope(context, 0.16, at, 0.11));
    oscillator.start(at);
    oscillator.stop(at + 0.12);
  }
}

export const sound = new Sound();
