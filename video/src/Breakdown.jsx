import React from "react";
import { Check } from "lucide-react";
import { easeInOut, progress, rise } from "./anim";
import { MiniBook } from "./Books";
import { BEATS } from "./timing";

// Ilustrasi: satu goal tahunan terbelah jadi bulan, minggu, lalu hari.
// Angkanya nyambung: 10 halaman x 6 hari = 60, x 4 minggu = 240 = 1 buku.
const LEFT = 400;
const WIDTH = 1410;
const HEIGHT = 150;
const GAP = 12;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const ROWS = [
  { label: "1 tahun", names: [""], value: "Baca 12 buku" },
  { label: "12 bulan", names: MONTHS, value: "1 buku" },
  { label: "4 minggu", names: [1, 2, 3, 4].map((n) => `Minggu ${n}`), value: "60 halaman" },
  { label: "7 hari", names: DAYS, value: "10 halaman" },
].map((row, i) => ({ ...row, y: 215 + i * 205, at: BEATS.breakdown[i] }));

const cellRect = (row, i) => {
  const width = (WIDTH - GAP * (row.names.length - 1)) / row.names.length;
  return { x: LEFT + i * (width + GAP), y: row.y, width };
};
const mix = (a, b, p) => a + (b - a) * p;

const Cell = ({ row, parent, index, t }) => {
  const count = row.names.length;
  const isDay = row.label === "7 hari";
  const isRest = isDay && index === 6;
  const target = cellRect(row, index);
  // Mulai sebagai irisan kotak induknya, lalu menyebar ke tempatnya sendiri
  const from = parent
    ? { ...cellRect(parent, 0), width: cellRect(parent, 0).width / count }
    : { ...target, width: 0 };
  if (parent) from.x += index * from.width;
  const p = progress(t, row.at, 0.75, easeInOut);
  const text = progress(t, row.at + 0.5, 0.35);
  const checkAt = BEATS.dayChecks[index];
  const checked = isDay && !isRest && t >= checkAt;
  // Kotak pertama menyala sesaat sebelum terbelah lagi
  const next = ROWS[ROWS.indexOf(row) + 1];
  const isActive = !parent || (next && index === 0 && t >= next.at - 0.3);
  const small = count === 12;
  // Ruang untuk buku: di bawah teks pada baris tahun, di atas teks pada bulan
  const bookSpace = !parent ? "pb-[66px]" : small ? "pt-[58px]" : "";

  return (
    <div
      className={`absolute flex flex-col items-center justify-center overflow-hidden whitespace-nowrap rounded-2xl border-2 ${
        isActive || checked
          ? "border-lime-300 bg-lime-300 text-black"
          : "border-white/15 bg-[#1a1a1d] text-white"
      }`}
      style={{
        left: mix(from.x, target.x, p),
        top: mix(from.y, target.y, p),
        width: mix(from.width, target.width, p),
        height: HEIGHT,
        zIndex: ROWS.length - ROWS.indexOf(row), // keluar dari balik induknya
        opacity: progress(t, row.at, 0.12),
      }}
    >
      <div className={`flex flex-col items-center ${bookSpace}`} style={{ opacity: text }}>
        {row.names[index] && (
          <span className={`font-bold ${small ? "text-[28px] leading-8" : "text-4xl"}`}>
            {row.names[index]}
          </span>
        )}
        <span
          className={
            parent
              ? `font-semibold opacity-75 ${small ? "text-2xl leading-7" : "mt-2 text-[28px]"}`
              : "text-5xl font-black tracking-tight"
          }
        >
          {isRest ? "Istirahat" : row.value}
        </span>
      </div>
      {checked && (
        <span
          className="absolute right-2.5 top-2.5"
          style={{ transform: `scale(${progress(t, checkAt, 0.3)})` }}
        >
          <Check size={30} strokeWidth={4} />
        </span>
      )}
    </div>
  );
};

/** Corong dari kotak induk ke seluruh baris di bawahnya. */
const Funnel = ({ parent, row, t }) => {
  const { x, y, width } = cellRect(parent, 0);
  const top = y + HEIGHT;
  return (
    <polygon
      points={`${x},${top} ${x + width},${top} ${LEFT + WIDTH},${row.y} ${LEFT},${row.y}`}
      opacity={progress(t, row.at + 0.45, 0.4)}
    />
  );
};

const [YEAR, MONTH] = ROWS;

/** 12 buku muncul di baris tahun, lalu salinannya jatuh ke bulan masing-masing. */
const Books = ({ t }) => {
  const fall = progress(t, MONTH.at, 0.75, easeInOut);
  return MONTHS.map((name, i) => {
    const { x, width } = cellRect(MONTH, i);
    const p = progress(t, YEAR.at + 0.45 + i * 0.05, 0.35);
    const left = x + width / 2 - 22;
    const start = YEAR.y + 82;
    return (
      <React.Fragment key={name}>
        <div className="absolute z-10" style={{ left, top: start, transform: `scale(${p})` }}>
          <MiniBook />
        </div>
        {t >= MONTH.at && (
          <div className="absolute z-10" style={{ left, top: mix(start, MONTH.y + 14, fall) }}>
            <MiniBook />
          </div>
        )}
      </React.Fragment>
    );
  });
};

/** Kalimat yang berganti setiap kali baris baru muncul. */
const Caption = ({ t, captions }) => {
  const index = Math.max(0, ROWS.findLastIndex((row) => t >= row.at - 0.1));
  const [title, highlight] = captions[index];
  return (
    <h1
      className="absolute inset-x-0 top-[62px] text-center text-[84px] leading-none font-black tracking-tight text-white"
      style={rise(progress(t, ROWS[index].at - 0.1, 0.45), 40)}
    >
      {title} <span className="text-lime-300">{highlight}</span>
    </h1>
  );
};

export const Breakdown = ({ t, captions }) => (
  <>
    <Caption t={t} captions={captions} />
    <Books t={t} />
    <svg className="absolute inset-0 h-full w-full fill-lime-300/15">
      {ROWS.slice(1).map((row, i) => (
        <Funnel key={row.label} parent={ROWS[i]} row={row} t={t} />
      ))}
    </svg>
    {ROWS.map((row, r) => (
      <React.Fragment key={row.label}>
        <div
          className="absolute left-[110px] flex items-center text-5xl font-black tracking-tight text-white"
          style={{ top: row.y, height: HEIGHT, ...rise(progress(t, row.at + 0.2, 0.5), 40) }}
        >
          {r === 0 ? new Date().getFullYear() : row.label}
        </div>
        {row.names.map((name, i) => (
          <Cell key={name} row={row} parent={ROWS[r - 1]} index={i} t={t} />
        ))}
      </React.Fragment>
    ))}
  </>
);
