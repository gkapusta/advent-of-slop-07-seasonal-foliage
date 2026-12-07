// Quiet sound, off until asked for: a glassy note when a crystal starts, and breath on the glass.
let ac: AudioContext | null = null;
let out: GainNode | null = null;
let breathGain: GainNode | null = null;
let on = false;
let lastNote = 0;

const NOTES = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25] as const;

export function setOn(value: boolean): void {
  on = value;
  if (!on) {
    if (ac !== null) void ac.suspend();
    return;
  }
  try {
    if (ac === null) {
      ac = new AudioContext();
      out = ac.createGain();
      out.gain.value = 0.9;
      // A long soft echo, so notes hang in the room.
      const delay = ac.createDelay(1);
      delay.delayTime.value = 0.37;
      const feedback = ac.createGain();
      feedback.gain.value = 0.42;
      out.connect(ac.destination);
      out.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      feedback.connect(ac.destination);
      // Breath: filtered noise, silent until the glass is breathed on.
      const buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ac.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 700;
      filter.Q.value = 0.6;
      breathGain = ac.createGain();
      breathGain.gain.value = 0;
      noise.connect(filter);
      filter.connect(breathGain);
      breathGain.connect(ac.destination);
      noise.start();
    }
    void ac.resume();
  } catch {
    ac = null;
  }
}

/** A note for a new crystal. across: where it started, 0 left to 1 right. */
export function chime(across: number): void {
  if (!on || ac === null || out === null) return;
  const now = ac.currentTime;
  if (now - lastNote < 0.35) return;
  lastNote = now;
  const freq = NOTES[Math.floor(Math.random() * NOTES.length)] as number;
  const pan = ac.createStereoPanner();
  pan.pan.value = across * 1.4 - 0.7;
  pan.connect(out);
  for (const [mult, vol] of [
    [1, 0.05],
    [2.01, 0.018],
    [3.02, 0.006],
  ] as const) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2 / mult);
    osc.connect(gain);
    gain.connect(pan);
    osc.start(now);
    osc.stop(now + 3.4);
  }
}

export function breath(level: number): void {
  if (ac === null || breathGain === null) return;
  breathGain.gain.setTargetAtTime(on ? level * 0.05 : 0, ac.currentTime, 0.15);
}
