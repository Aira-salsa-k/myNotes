// Efek suara digabung offline menjadi satu buffer, jadi preview dan
// hasil akhir memakai campuran yang sama persis. Lisensi: video/audio/LISENSI.md
import { TIMELINE, TOTAL_SECONDS } from "./scenes";
import { BEATS } from "./timing";

const files = import.meta.glob("../audio/*.{ogg,wav}", {
  eager: true,
  query: "?url",
  import: "default",
});
const url = (name) => files[`../audio/${name}`];

const at = (id, seconds) => TIMELINE.find((s) => s.id === id).start + seconds;

export const CUES = [
  { time: at("masalah", BEATS.openingLines[0]), file: "swish-1.wav", gain: 0.35 },
  { time: at("masalah", BEATS.openingLines[1]), file: "pluck_001.ogg", gain: 0.45 },
  ...TIMELINE.slice(1).map((s, i) => ({
    time: s.start - 0.12,
    file: i % 2 ? "swish-3.wav" : "swish-1.wav",
    gain: 0.35,
  })),
  { time: at("tentukan", BEATS.targetHit), file: "click_003.ogg", gain: 0.7 },
  ...BEATS.mapTasks.map((s) => ({
    time: at("petakan", s),
    file: "select_002.ogg",
    gain: 0.45,
  })),
  ...BEATS.steps.map((s, i) => ({
    time: at("konsisten", s),
    file: "pluck_001.ogg",
    gain: 0.4,
    rate: [1, 1.122, 1.26, 1.498][i],
  })),
  { time: at("konsisten", BEATS.flagUp), file: "confirmation_001.ogg", gain: 0.45 },
  ...BEATS.pageFlips.map((s) => ({
    time: at("contoh", s),
    file: "swish-3.wav",
    gain: 0.18,
    rate: 1.5,
  })),
  ...BEATS.breakdown.map((s, i) => ({
    time: at("pecahan", s),
    file: "pluck_001.ogg",
    gain: 0.45,
    rate: [1, 1.122, 1.26, 1.498][i],
  })),
  ...BEATS.dayChecks.map((s) => ({
    time: at("pecahan", s),
    file: "select_002.ogg",
    gain: 0.35,
  })),
  { time: at("pecahan", BEATS.dayChecks.at(-1) + 0.3), file: "confirmation_001.ogg", gain: 0.45 },
  { time: at("hero", BEATS.heroCheck), file: "confirmation_001.ogg", gain: 0.5 },
  ...BEATS.chainCards.map((s, i) => ({
    time: at("terhubung", s),
    file: "pluck_001.ogg",
    gain: 0.45,
    rate: [1, 1.122, 1.26, 1.498][i],
  })),
  { time: at("fokus", BEATS.timerStart), file: "click_003.ogg", gain: 0.7 },
  ...BEATS.routineChecks.map((s) => ({
    time: at("rutinitas", s),
    file: "select_002.ogg",
    gain: 0.5,
  })),
  { time: at("rutinitas", BEATS.routineChecks.at(-1) + 0.25), file: "confirmation_001.ogg", gain: 0.45 },
  { time: at("rekap", BEATS.recapCount), file: "maximize_003.ogg", gain: 0.4 },
  { time: at("ajakan", BEATS.outroButton), file: "confirmation_002.ogg", gain: 0.55 },
];

export const mixAudio = async () => {
  const rate = 48000;
  const ctx = new OfflineAudioContext(2, TOTAL_SECONDS * rate, rate);
  const load = async (name) => {
    const res = await fetch(url(name));
    return ctx.decodeAudioData(await res.arrayBuffer());
  };
  const names = [...new Set(CUES.map((c) => c.file))];
  const sounds = await Promise.all(names.map(load));

  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -8;
  out.ratio.value = 6;
  out.connect(ctx.destination);
  const play = (buffer, time, gain, playbackRate = 1) => {
    const source = ctx.createBufferSource();
    const volume = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = playbackRate;
    volume.gain.value = gain;
    source.connect(volume).connect(out);
    source.start(Math.max(0, time));
  };

  CUES.forEach((c) => play(sounds[names.indexOf(c.file)], c.time, c.gain, c.rate));
  return ctx.startRendering();
};
