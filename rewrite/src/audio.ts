import type { Car } from "./sim.ts";
import { wrap } from "./track.ts";
// Synthesize one combustion cycle and resample it as a mechanical layer.
export function audio() {
  const ctx = new AudioContext(),
    master = ctx.createGain(),
    limit = ctx.createDynamicsCompressor();
  master.gain.value = 0;
  master.connect(limit);
  limit.connect(ctx.destination);
  const echo = ctx.createDelay(),
    send = ctx.createGain(),
    feedback = ctx.createGain();
  echo.delayTime.value = 0.092;
  feedback.gain.value = 0.34;
  send.gain.value = 0;
  master.connect(send).connect(echo).connect(limit);
  echo.connect(feedback).connect(echo);
  function sample(seconds: number, noise = false) {
    const buffer = ctx.createBuffer(
        1,
        Math.round(ctx.sampleRate * seconds),
        ctx.sampleRate,
      ),
      samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = (i / samples.length) * Math.PI * 2;
      samples[i] = noise
        ? Math.random() * 2 - 1
        : 0.54 * Math.sin(t) +
          0.18 * Math.sin(3 * t) +
          0.12 * Math.sin(6 * t) +
          0.08 * Math.sin(9 * t);
    }
    return buffer;
  }
  const motor = sample(0.01),
    noise = sample(0.6, true);
  function layer(buffer: AudioBuffer, frequency: number) {
    const src = ctx.createBufferSource(),
      pan = ctx.createStereoPanner(),
      vol = ctx.createGain(),
      eq = ctx.createBiquadFilter();
    src.buffer = buffer;
    src.loop = true;
    eq.frequency.value = frequency;
    vol.gain.value = 0;
    src.connect(eq);
    eq.connect(pan);
    pan.connect(vol);
    vol.connect(master);
    src.start();
    return (rate: number, level: number, x = 0) => {
      src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.045);
      vol.gain.setTargetAtTime(level, ctx.currentTime, 0.06);
      pan.pan.setTargetAtTime(x, ctx.currentTime, 0.05);
    };
  }
  const voices = Array.from({ length: 5 }, () => layer(motor, 2400));
  const wind = layer(noise, 650),
    spray = layer(noise, 6500),
    slide = layer(noise, 2100);
  const electric = ctx.createOscillator(),
    power = ctx.createGain();
  electric.type = "triangle";
  power.gain.value = 0;
  electric.connect(power);
  power.connect(master);
  electric.start();
  let last = 0,
    gear = 1;
  function signal(freq: number) {
    const sound = ctx.createOscillator(),
      g = ctx.createGain();
    sound.frequency.value = freq;
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    sound.connect(g);
    g.connect(master);
    sound.start();
    sound.stop(ctx.currentTime + 0.2);
  }
  return {
    resume: () => ctx.resume(),
    mute: () => master.gain.setTargetAtTime(0, ctx.currentTime, 0.03),
    signal,
    update(
      cars: Car[],
      length: number,
      rain: number,
      level: number,
      track: number,
    ) {
      const fraction = wrap(cars[0].s, length) / length;
      send.gain.setTargetAtTime(
        track === 1 && fraction > 0.37 && fraction < 0.44 ? 0.47 : 0,
        ctx.currentTime,
        0.1,
      );
      master.gain.setTargetAtTime(level / 100, ctx.currentTime, 0.03);
      const c = cars[0],
        distance = (b: Car) =>
          wrap(b.s - c.s + length / 2, length) - length / 2;
      const field = [
        c,
        ...cars
          .slice(1)
          .sort((a, b) => Math.abs(distance(a)) - Math.abs(distance(b))),
      ];
      voices.forEach((voice, i) => {
        const o = field[i];
        if (!o) {
          voice(1, 0);
          return;
        }
        const g = Math.min(8, Math.floor(o.v / 11) + 1);
        const d = distance(o);
        voice(
          (0.64 + (o.v / (1 + g * 0.57)) * 0.21) *
            (1 - (Math.sign(d) * (o.v - c.v)) / 380),
          i ? 0.13 / (1 + Math.abs(d) * 0.1) : 0.33,
          Math.tanh((c.d - o.d) * 0.3),
        );
        if (!i && gear !== g) {
          signal(gear > g ? 180 : 105);
          gear = g;
        }
      });
      wind(1, c.v * 0.003);
      spray(1, rain * 0.09);
      slide(1, Math.min(0.19, Math.abs(c.side) * 0.02));
      electric.frequency.setTargetAtTime(
        330 + c.v * 10,
        ctx.currentTime,
        0.035,
      );
      power.gain.setTargetAtTime(
        c.charge < last ? 0.045 : 0,
        ctx.currentTime,
        0.04,
      );
      last = c.charge;
    },
  };
}
