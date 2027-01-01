import React from "react";
import { easeInOut, progress } from "./anim";
import { BEATS } from "./timing";

/** Buku kecil tertutup, terbaca di atas hijau maupun gelap. */
export const MiniBook = () => (
  <svg width="44" height="54" viewBox="0 0 44 54" className="block">
    <rect x="2" y="2" width="40" height="50" rx="6" fill="white" stroke="#0d0d0f" strokeWidth="3" />
    <path d="M12 3 V51" stroke="#0d0d0f" strokeWidth="3" />
    <path d="M20 16 H34 M20 25 H30" stroke="#0d0d0f" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);

const TOP = 48;
const BOTTOM = 204;
const PAGE = 112;

/** Satu lembar yang berputar pada punggung buku: 0 = kanan, 1 = kiri. */
const Leaf = ({ p, cover }) => {
  const angle = p * Math.PI;
  const side = Math.cos(angle);
  const lift = Math.sin(angle) * 34;
  const width = cover ? PAGE + 8 : PAGE;
  const pad = cover ? 7 : 0;
  const x = 120 + side * width;
  const mid = 120 + (side * width) / 2;
  const edge = (y, bend) => `Q${mid} ${y - lift - bend} `;
  const line = (y, size) =>
    `M${120 + side * 18} ${y - lift * 0.2} L${120 + side * size} ${y - lift * 0.8}`;
  return (
    <g>
      <path
        d={`M120 ${TOP - pad} ${edge(TOP - pad, 10)}${x} ${TOP - pad - lift} V${BOTTOM + pad - lift} ${edge(BOTTOM + pad, 10)}120 ${BOTTOM + pad} Z`}
        fill={cover ? "#bef264" : "white"}
        stroke="#0d0d0f"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {!cover && Math.abs(side) > 0.25 && (
        <path
          d={[line(80, 92), line(104, 92), line(128, 92), line(152, 60)].join(" ")}
          stroke="#a1a1aa"
          strokeWidth="6"
          strokeLinecap="round"
        />
      )}
    </g>
  );
};

/** Buku tertutup yang terbuka, lalu halamannya terbalik satu per satu. */
export const OpenBook = ({ t }) => {
  const [coverAt, ...flips] = BEATS.pageFlips;
  const open = progress(t, coverAt, 0.55, easeInOut);
  const leaves = [
    { cover: true, p: open },
    // Halaman kiri pertama ikut terbuka bersama sampul
    { p: open },
    ...flips.map((at) => ({ p: progress(t, at, 0.5, easeInOut) })),
  ].map((leaf, i) => ({ ...leaf, id: i }));
  // Sisi kanan: lembar awal paling atas. Sisi kiri: lembar akhir paling atas.
  const right = leaves.filter((l) => l.p < 0.5).reverse();
  const left = leaves.filter((l) => l.p >= 0.5);
  const enter = progress(t, 0, 0.35);
  return (
    <svg
      width="440"
      height="400"
      viewBox="-12 0 264 240"
      fill="none"
      className="overflow-visible"
      style={{
        opacity: enter,
        transform: `translateX(${(1 - open) * -100}px) scale(${0.8 + enter * 0.2})`,
      }}
    >
      <Leaf cover p={0} />
      <Leaf p={0} />
      {[...right, ...left].map((l) => (
        <Leaf key={l.id} p={l.p} cover={l.cover} />
      ))}
    </svg>
  );
};
