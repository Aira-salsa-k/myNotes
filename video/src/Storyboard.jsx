import React from "react";
import { FPS, HEIGHT, TIMELINE, TOTAL_SECONDS, WIDTH, captionsOf } from "./scenes";
import { Player } from "./Player";
import { ScaledFrame } from "./ScaledFrame";

const time = (seconds) =>
  `00:${seconds.toLocaleString("id-ID", { minimumIntegerDigits: 2, minimumFractionDigits: 1 })}`;

const Frame = ({ scene }) => (
  <a
    href={`?scene=${scene.id}`}
    target="_blank"
    rel="noreferrer"
    aria-label={`Buka adegan ${scene.name} ukuran penuh`}
    className="block rounded-xl overflow-hidden border border-white/10 hover:border-lime-300/50 focus-visible:outline-2 focus-visible:outline-lime-300"
  >
    <ScaledFrame src={`?scene=${scene.id}`} title={scene.name} />
  </a>
);

const Detail = ({ label, children }) => (
  <div>
    <dt className="text-sm text-gray-500">{label}</dt>
    <dd className="mt-1 text-base text-gray-200 leading-relaxed">{children}</dd>
  </div>
);

export const Storyboard = () => (
  <main className="max-w-[1500px] mx-auto px-6 py-6">
    <h1 className="text-2xl font-bold text-white">Iklan Reminderkuh</h1>
    <p className="mt-1 text-sm text-gray-400">
      {TOTAL_SECONDS} detik, {WIDTH}×{HEIGHT}, {FPS} fps, {TIMELINE.length} adegan.
    </p>
    <div className="mt-4">
      <Player />
    </div>
    <h2 className="mt-20 text-3xl font-bold text-white">Storyboard</h2>
    <p className="mt-2 text-gray-400">Klik gambar untuk melihat ukuran penuh.</p>
    <ol className="mt-12 space-y-14">
      {TIMELINE.map((scene, i) => (
        <li key={scene.id} className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-8 items-start">
          <Frame scene={scene} />
          <div>
            <h3 className="text-2xl font-bold text-white">
              {i + 1}. {scene.name}
            </h3>
            <p className="mt-1 text-sm text-lime-300 tabular-nums">
              {time(scene.start)} – {time(scene.end)} ({scene.frames} frame)
            </p>
            <dl className="mt-5 space-y-4">
              <Detail label="Suara">{scene.sound}</Detail>
              <Detail label="Teks di layar">
                {captionsOf(scene).map((pair) => pair.join(" ")).join(" → ")}
              </Detail>
              <Detail label="Gerakan">{scene.motion}</Detail>
              <Detail label="Komponen asli">{scene.components}</Detail>
            </dl>
          </div>
        </li>
      ))}
    </ol>
  </main>
);
