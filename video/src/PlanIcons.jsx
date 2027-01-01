import React from "react";
import { clamp, easeInOut, progress } from "./anim";
import { BEATS } from "./timing";

// Ikon beranimasi untuk adegan ajakan. Kanvas 240 x 240, semua gerak dari `t`.
const LIME = "#bef264";
const Icon = ({ children }) => (
  <svg
    width="400"
    height="400"
    viewBox="0 0 240 240"
    fill="none"
    stroke={LIME}
    strokeWidth="9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="overflow-visible"
  >
    {children}
  </svg>
);

/** Garis yang tergambar sesuai progres; ujung bulatnya tidak bocor saat 0. */
const Draw = ({ d, p, ...rest }) =>
  p > 0 && (
    <path d={d} pathLength="1" strokeDasharray="1 2" strokeDashoffset={1 - p} {...rest} />
  );

/** Membesar dari titik (x, y) dengan sedikit pantulan. */
const Pop = ({ x, y, p, children }) => {
  const scale = p * (1 + 0.35 * Math.sin(Math.PI * p));
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`}>
      {children}
    </g>
  );
};

const circle = (r) =>
  `M120 ${120 - r} a${r} ${r} 0 1 1 0 ${2 * r} a${r} ${r} 0 1 1 0 ${-2 * r}`;

export const TargetIcon = ({ t }) => {
  const hit = BEATS.targetHit;
  const flight = (1 - clamp((t - hit + 0.25) / 0.25)) * 190;
  const since = Math.max(0, t - hit);
  const shake = since ? Math.sin(since * 45) * 7 * Math.exp(-since * 7) : 0;
  const wave = progress(t, hit, 0.6);
  return (
    <Icon>
      {since > 0 && (
        <circle cx="120" cy="120" r={95 + wave * 45} strokeWidth="4" opacity={(1 - wave) * 0.8} />
      )}
      <Draw d={circle(95)} p={progress(t, 0.1, 0.5, easeInOut)} stroke="white" />
      <Draw d={circle(60)} p={progress(t, 0.2, 0.5, easeInOut)} stroke="white" />
      <Pop x={120} y={120} p={progress(t, 0.35, 0.35)}>
        <circle cx="120" cy="120" r="24" fill={LIME} stroke="none" />
      </Pop>
      {t > hit - 0.25 && (
        <g transform={`translate(${flight} ${-flight}) rotate(${shake} 120 120)`}>
          {/* Garis gelap di bawahnya memisahkan panah dari lingkaran */}
          <path d="M120 120 L212 28" stroke="#0d0d0f" strokeWidth="24" />
          <path d="M120 120 L212 28 M188 52 V24 L212 2 V28 H238 L216 52 Z" />
        </g>
      )}
    </Icon>
  );
};

const TASK_Y = [40, 120, 200];

export const MapIcon = ({ t }) => (
  <Icon>
    {TASK_Y.map((y, i) => {
      const at = BEATS.mapTasks[i];
      const p = progress(t, at, 0.35);
      return (
        <React.Fragment key={y}>
          <Draw
            d={`M38 120 C80 120 70 ${y} 110 ${y}`}
            p={progress(t, at - 0.35, 0.4, easeInOut)}
            stroke="white"
            opacity="0.55"
          />
          <Pop x={136} y={y} p={p}>
            <rect x="112" y={y - 24} width="48" height="48" rx="13" fill={LIME} stroke="none" />
            <Draw
              d={`M124 ${y} l9 9 l16 -18`}
              p={progress(t, at + 0.12, 0.25)}
              stroke="black"
              strokeWidth="8"
            />
          </Pop>
          <Draw d={`M182 ${y} H236`} p={progress(t, at + 0.1, 0.35)} stroke="white" />
        </React.Fragment>
      );
    })}
    <Pop x={24} y={120} p={progress(t, 0.1, 0.35)}>
      <circle cx="24" cy="120" r="22" fill={LIME} stroke="none" />
      <circle cx="24" cy="120" r="8" fill="#0d0d0f" stroke="none" />
    </Pop>
  </Icon>
);

export const StepsIcon = ({ t }) => {
  const flag = progress(t, BEATS.flagUp, 0.4);
  // Kain bendera melambai pelan setelah terpasang
  const wave = Math.sin((t - BEATS.flagUp) * 7) * 4;
  return (
    <Icon>
      {BEATS.steps.map((at, i) => {
        const full = 40 + i * 32;
        const height = full * progress(t, at, 0.4);
        return (
          <rect
            key={at}
            x={6 + i * 59}
            y={232 - height}
            width="50"
            height={height}
            rx={Math.min(11, height / 2)}
            fill={i === 3 ? LIME : "white"}
            fillOpacity={i === 3 ? 1 : 0.25 + i * 0.2}
            stroke="none"
          />
        );
      })}
      <Pop x={208} y={96} p={flag}>
        <path d="M208 92 V12" stroke="white" />
        <path
          d={`M208 14 Q184 ${6 + wave} 158 ${18 + wave} L158 ${52 + wave} Q184 ${40 + wave} 208 50 Z`}
          fill={LIME}
        />
      </Pop>
    </Icon>
  );
};
