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

  /** Pasos al rodear el mostrador y el chasquido del fluorescente. */
  footsteps() {
    for (let i = 0; i < 3; i++) {
      this.burst(0.5, i * 0.25, 0.07, 240);
      this.ring(85, 0.25, i * 0.25, 0.1);
    }
    [1.15, 1.35, 1.5].forEach((delay) => this.burst(0.12, delay, 0.03, 3600));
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

  /** Una sílaba: zumbido de garganta con dos resonancias, que es lo que suena a voz. */
  private syllable() {
    const context = this.running;
    if (!context) return;
    const at = context.currentTime;
    const length = 0.1 + Math.random() * 0.05;
    const pitch = 125 + Math.random() * 45;
    const throat = context.createOscillator();
    throat.type = "sawtooth";
    throat.frequency.setValueAtTime(pitch, at);
    throat.frequency.linearRampToValueAtTime(pitch * 0.85, at + length);
    const voice = this.envelope(context, 0.75, at, length);
    for (const formant of [420 + Math.random() * 350, 1100 + Math.random() * 700]) {
      const mouth = context.createBiquadFilter();
      mouth.type = "bandpass";
      mouth.frequency.value = formant;
      mouth.Q.value = 3;
      throat.connect(mouth).connect(voice);
    }
    throat.start(at);
    throat.stop(at + length);
  }
}

export const sound = new Sound();
