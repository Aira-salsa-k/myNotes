import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { TIMELINE, TOTAL_SECONDS, sceneAt } from "./scenes";
import { ScaledFrame } from "./ScaledFrame";
import { mixAudio } from "./audio";

export const Player = () => {
  const frame = useRef(null);
  const audio = useRef({ ctx: null, source: null, startedAt: 0 });
  const [time, setTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [mix, setMix] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    mixAudio()
      .then((buffer) => isCurrent && setMix(buffer))
      .catch((e) => isCurrent && setError(`Audio gagal dimuat: ${e.message}`));
    return () => {
      isCurrent = false;
    };
  }, []);

  const show = useCallback((seconds) => {
    setTime(seconds);
    frame.current?.contentWindow?.film?.renderAt(seconds);
  }, []);

  const stop = useCallback(() => {
    const { source } = audio.current;
    if (source) source.stop();
    audio.current.source = null;
    setIsPlaying(false);
  }, []);

  const play = async (from) => {
    stop();
    const a = audio.current;
    a.ctx ||= new AudioContext();
    await a.ctx.resume();
    a.source = a.ctx.createBufferSource();
    a.source.buffer = mix;
    a.source.connect(a.ctx.destination);
    a.startedAt = a.ctx.currentTime - from;
    a.source.start(0, from);
    setIsPlaying(true);
  };

  // Jam audio jadi acuan, supaya gambar tidak pernah meleset dari suara
  useEffect(() => {
    if (!isPlaying) return undefined;
    let id = 0;
    const tick = () => {
      const { ctx, startedAt } = audio.current;
      const now = ctx.currentTime - (ctx.outputLatency || 0) - startedAt;
      if (now >= TOTAL_SECONDS) {
        show(TOTAL_SECONDS);
        stop();
        return;
      }
      show(Math.max(0, now));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [isPlaying, show, stop]);

  const seek = (seconds) => {
    if (isPlaying) play(seconds);
    else show(seconds);
  };
  const current = sceneAt(time);

  return (
    <section
      aria-label="Pemutar animasi"
      className="mx-auto max-w-[calc((100vh-15rem)*16/9)] min-w-0"
    >
      <div className="rounded-xl overflow-hidden border border-white/10">
        <ScaledFrame ref={frame} src="?film" title="Animasi iklan" />
      </div>
      <div className="mt-4 flex items-center gap-4">
        <button
          type="button"
          disabled={!mix}
          onClick={() =>
            isPlaying ? stop() : play(time >= TOTAL_SECONDS ? 0 : time)
          }
          className="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-5 py-3 font-bold text-black hover:bg-lime-400 disabled:opacity-50"
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} />}
          {isPlaying ? "Jeda" : "Putar"}
        </button>
        <input
          type="range"
          min="0"
          max={TOTAL_SECONDS}
          step={1 / 60}
          value={time}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label="Posisi waktu"
          className="flex-1 accent-lime-300"
        />
        <span className="w-28 text-right tabular-nums text-gray-300">
          {time.toFixed(1)} / {TOTAL_SECONDS} dtk
        </span>
      </div>
      {error && <p className="mt-3 text-red-400">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {TIMELINE.map((scene, i) => (
          <button
            key={scene.id}
            type="button"
            onClick={() => seek(scene.start)}
            aria-current={scene.id === current.id}
            className={`rounded-lg border px-3 py-1.5 text-sm ${
              scene.id === current.id
                ? "border-lime-300/50 text-lime-300"
                : "border-white/10 text-gray-400 hover:text-white"
            }`}
          >
            {i + 1}. {scene.name}
          </button>
        ))}
      </div>
    </section>
  );
};
