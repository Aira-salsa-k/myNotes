import React, { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Backdrop, SceneFrame } from "./SceneFrame";
import { HEIGHT, TIMELINE, TOTAL_SECONDS, WIDTH, sceneAt } from "./scenes";
import { syncStores } from "./demoStores";

/**
 * Seluruh film pada satu detik tertentu. `window.film.renderAt(detik)` dipakai
 * oleh pemutar preview dan nanti oleh render per frame, jadi hasilnya sama.
 */
export const Film = ({ only }) => {
  const [time, setTime] = useState(only ? only.start : 0);
  const current = only ?? sceneAt(time);

  useEffect(() => {
    const renderAt = (seconds) => {
      const next = Math.min(Math.max(0, seconds), TOTAL_SECONDS - 0.0001);
      const scene = sceneAt(next);
      flushSync(() => {
        syncStores(scene.id, next - scene.start);
        setTime(next);
      });
    };
    document.fonts.ready.then(() => {
      if (only) {
        // Gambar diam storyboard: sesaat sebelum adegan keluar
        renderAt(only.end - 0.4);
        renderAt(only.end - 0.35);
      } else {
        // Panaskan tiap adegan sekali supaya tidak tersendat saat diputar
        TIMELINE.forEach((s) => {
          renderAt(s.start);
          renderAt(s.end - 0.5);
        });
        renderAt(0);
      }
      window.film = { renderAt };
    });
  }, [only]);

  return (
    <div
      className="film relative overflow-hidden bg-[#0d0d0f] text-white"
      style={{ width: WIDTH, height: HEIGHT }}
    >
      {/* Transisi bawaan komponen dimatikan: semua gerakan ditentukan oleh waktu */}
      <style>{`.film *, .film *::before, .film *::after { transition: none !important; animation: none !important; } html, body { overflow: hidden; }`}</style>
      <Backdrop time={time} />
      {(only ? [only] : TIMELINE).map((scene) => (
        <SceneFrame
          key={scene.id}
          scene={scene}
          active={scene.id === current.id}
          // Konstan untuk adegan yang tidak tampil, jadi tidak dirender ulang
          t={Math.min(Math.max(0, time - scene.start), scene.seconds)}
        />
      ))}
    </div>
  );
};
