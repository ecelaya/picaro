// Sonido sintetizado con Web Audio: sin archivos que descargar ni licencias.

const MASTER = 0.9;

type Place = "street" | "shop" | "office";

/** Fondo de ruido filtrado: lluvia en la tienda; en la oficina, la ría a lo lejos. */
const BACKGROUND: Record<Place, number> = { street: 0.3, shop: 0.12, office: 0.035 };

/** Tono de cada murmullo, en hercios: al empezar la frase y al terminarla. */
const VOICES = {
  evaristo: { top: 88, bottom: 72, fall: 2.5, muffle: 260 },
  remedios: { top: 232, bottom: 186, fall: 7, muffle: 620 },
  /** Remedios mientras la borran: cada vez más grave. */
  remediosFading: { top: 150, bottom: 84, fall: 6, muffle: 340 },
  paco: { top: 128, bottom: 104, fall: 4, muffle: 520 },
  fermin: { top: 156, bottom: 126, fall: 4, muffle: 560 },
  alvaro: { top: 104, bottom: 84, fall: 3, muffle: 330 },
};

class Sound {
  private context?: AudioContext;
  private master?: GainNode;
  private rain?: GainNode;
  private noise?: AudioBuffer;
  private ticking?: ReturnType<typeof setInterval>;
  private enabled = true;
  private place: Place = "street";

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
  setPlace(place: Place) {
    this.place = place;
    if (this.context) this.rain!.gain.setTargetAtTime(BACKGROUND[this.place], this.context.currentTime, 0.4);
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

  /** Un sobre sale volando. */
  whoosh() {
    [500, 900, 1500, 2300].forEach((pitch, i) => this.burst(0.16, i * 0.05, 0.12, pitch));
  }

  /** Remedios abre un correo: tecleo y aviso. */
  openMail() {
    for (let i = 0; i < 5; i++) this.burst(0.09, i * 0.07 + Math.random() * 0.03, 0.03, 1900);
    this.ring(988, 0.035, 0.42, 0.18);
  }

  /** El documento se escapa. */
  leaked() {
    this.whoosh();
    [784, 988, 1175, 1568].forEach((pitch, i) => this.ring(pitch, 0.08, 0.15 + i * 0.1, 0.5));
  }

  refused() {
    this.ring(330, 0.09, 0, 0.25);
    this.ring(247, 0.09, 0.18, 0.4);
  }

  /** Cae la reja de la cuarentena. */
  quarantine() {
    this.burst(0.5, 0, 0.12, 500);
    for (let i = 0; i < 4; i++) this.ring(i % 2 ? 466 : 622, 0.05, 0.1 + i * 0.16, 0.15);
  }

  /** Un sello de caucho contra el papel. */
  stamp() {
    this.burst(0.6, 0, 0.09, 320);
    this.ring(72, 0.3, 0, 0.18);
  }

  /** El monitor de tubo se apaga. */
  powerDown() {
    [880, 620, 420, 270, 160, 90].forEach((pitch, i) => this.ring(pitch, 0.07, i * 0.07, 0.16));
    this.burst(0.2, 0.42, 0.05, 1600);
  }

  /** Pasos al rodear el mostrador. */
  footsteps() {
    for (let i = 0; i < 4; i++) {
      this.burst(0.5, i * 0.32, 0.07, 240);
      this.ring(85, 0.25, i * 0.32, 0.1);
    }
  }

  /**
   * Refunfuño de Evaristo o murmullo de Remedios, a boca cerrada. Es una sola voz continua cuyo
   * volumen y timbre ondulan por sílabas. Devuelve la función que lo calla.
   */
  mumble(durationMs: number, who: keyof typeof VOICES = "evaristo"): () => void {
    const { top, bottom, fall, muffle } = VOICES[who];
    const context = this.context;
    if (!context || !this.enabled) return () => {};
    const start = context.currentTime + 0.05;
    const end = start + durationMs / 1000 - 0.3;

    const throat = context.createOscillator();
    throat.type = "sawtooth";
    const closedMouth = context.createBiquadFilter();
    closedMouth.type = "lowpass";
    closedMouth.Q.value = 1.5;
    const chest = context.createBiquadFilter();
    chest.type = "peaking";
    chest.frequency.value = 230;
    chest.gain.value = 8;
    const voice = context.createGain();
    voice.gain.setValueAtTime(0, start);
    throat.connect(closedMouth).connect(chest).connect(voice).connect(this.master!);

    // Cada frase empieza algo más aguda y va cayendo, como al hablar.
    let pitch = top;
    for (let at = start; at < end; ) {
      const syllable = 0.16 + Math.random() * 0.14;
      throat.frequency.setTargetAtTime(pitch + Math.random() * 8, at, 0.05);
      closedMouth.frequency.setTargetAtTime(muffle + Math.random() * 240, at, 0.04);
      voice.gain.setTargetAtTime(0.1 + Math.random() * 0.05, at, 0.03);
      voice.gain.setTargetAtTime(0.03, at + syllable * 0.65, 0.035);
      at += syllable;
      pitch -= fall;
      if (pitch < bottom) {
        pitch = top;
        voice.gain.setTargetAtTime(0, at, 0.05);
        at += 0.28;
      }
    }
    voice.gain.setTargetAtTime(0, Math.max(start, end), 0.06);
    throat.start(start);
    throat.stop(Math.max(start, end) + 0.4);

    return () => {
      const now = context.currentTime;
      voice.gain.cancelScheduledValues(now);
      voice.gain.setTargetAtTime(0, now, 0.03);
      throat.stop(now + 0.2);
    };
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
    this.rain.gain.value = BACKGROUND[this.place];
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
    if (this.place === "office") this.burst(0.015, 0, 0.03, 3200);
  }
}

export const sound = new Sound();
