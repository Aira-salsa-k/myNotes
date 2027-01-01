import React, { useLayoutEffect, useMemo, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { DndContext } from "@dnd-kit/core";
import { GridPattern } from "../../src/components/ui/grid-pattern";
import { LANDING_CONTENT } from "../../src/feature/landing/landingContent";
import { HeroGoalPreview } from "../../src/feature/landing/components/HeroGoalPreview";
import { GoalCard } from "../../src/feature/bookshelf/components/GoalCard";
import { GoalList } from "../../src/feature/bookshelf/components/GoalList";
import { DailyRoutine } from "../../src/feature/bookshelf/components/DailyRoutine";
import { PomodoroTimer } from "../../src/feature/bookshelf/components/PomodoroTimer";
import { PomodoroSummary } from "../../src/feature/bookshelf/components/PomodoroSummary";
import { useGoalStore } from "../../src/feature/bookshelf/stores/useGoalStore";
import { OpenBook } from "./Books";
import { Breakdown } from "./Breakdown";
import { easeInOut, progress, rise } from "./anim";
import { MapIcon, StepsIcon, TargetIcon } from "./PlanIcons";
import { HEIGHT, SITE, WIDTH } from "./scenes";
import { BEATS } from "./timing";

/** Komponen asli diperbesar tanpa mengubah ukuran layout-nya sendiri. */
const Zoom = ({ x, y, width, height, scale, p = 1, distance = 90, children }) => (
  <div
    className="absolute origin-top-left"
    style={{
      left: x,
      top: y,
      width,
      height,
      opacity: p,
      transform: `translateY(${(1 - p) * distance}px) scale(${scale})`,
    }}
  >
    {children}
  </div>
);

/** Baris teks yang naik dari balik garis dasarnya. */
const Line = ({ p, className = "", children }) => (
  <span className="block overflow-hidden pb-[0.16em] -mb-[0.16em]">
    <span
      className={`block ${className}`}
      style={{ transform: `translateY(${(1 - p) * 115}%)` }}
    >
      {children}
    </span>
  </span>
);

const Copy = ({ scene, t, size = 92, at = 0.1, gap = 0.22 }) => (
  <h1
    className="font-black tracking-tight leading-[1.06] text-white"
    style={{ fontSize: size }}
  >
    <Line p={progress(t, at, 0.7)}>{scene.title}</Line>
    <Line p={progress(t, at + gap, 0.7)} className="text-lime-300">
      {scene.highlight}
    </Line>
  </h1>
);

const SideCopy = ({ scene, t, width = 640, size }) => (
  <div
    className="absolute left-[110px] inset-y-0 flex items-center z-10"
    style={{ width }}
  >
    <Copy scene={scene} t={t} size={size} />
  </div>
);

const useGoal = (id) => useGoalStore((s) => s.goals.find((g) => g.id === id));

const Masalah = ({ scene, t }) => (
  <div className="absolute inset-0 flex items-center justify-center text-center">
    <Copy
      scene={scene}
      t={t}
      size={136}
      at={BEATS.openingLines[0]}
      gap={BEATS.openingLines[1] - BEATS.openingLines[0]}
    />
  </div>
);

/** Ikon beranimasi di atas, teks di bawahnya. */
const withIcon = (icon) =>
  function IconScene({ scene, t }) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-20 text-center">
        {React.createElement(icon, { t })}
        <Copy scene={scene} t={t} size={128} at={0.1} gap={0.2} />
      </div>
    );
  };

const Pecahan = ({ scene, t }) => <Breakdown t={t} captions={scene.captions} />;

const Hero = ({ scene, t }) => {
  const ref = useRef(null);
  const done = t >= BEATS.heroCheck;
  const card = useMemo(() => {
    const source = LANDING_CONTENT.id.preview;
    const preview = {
      ...source,
      windowLabel: `Goal Terkoneksi • ${new Date().getFullYear()}`,
      interactiveHint: "",
      items: source.items.map((item) =>
        item.id === "routine" ? { ...item, defaultDone: done } : item
      ),
    };
    return <HeroGoalPreview key={String(done)} preview={preview} />;
  }, [done]);

  // Komponen melompat 92% -> 100%; angkanya dihaluskan mengikuti waktu
  useLayoutEffect(() => {
    if (!done) return;
    const value = 1 - (1 - progress(t, BEATS.heroCheck, 0.8)) / 12;
    const ring = ref.current.querySelectorAll("circle")[1];
    const length = Number(ring.getAttribute("stroke-dasharray"));
    ring.style.strokeDashoffset = length * (1 - value);
    ring.closest("svg").nextElementSibling.textContent = `${Math.round(value * 100)}%`;
    ref.current.querySelector(".h-full.bg-lime-300").style.width = `${value * 100}%`;
  });

  return (
    <>
      <SideCopy scene={scene} t={t} width={760} size={104} />
      <Zoom x={960} y={118} width={530} height={530} scale={1.6} p={progress(t, 0.3, 0.9)} distance={220}>
        <div ref={ref}>{card}</div>
      </Zoom>
    </>
  );
};

const LevelCard = React.memo(({ label, id }) => {
  const goal = useGoal(id);
  return (
    <div className="w-[270px]">
      <p className="mb-2 text-xs font-black uppercase tracking-widest text-lime-300">
        {label}
      </p>
      {goal && <GoalCard goal={goal} />}
    </div>
  );
});

const CHILD_LEVELS = [
  ["Bulanan", "-Dec", 230],
  ["Mingguan", "-weekly", 540],
  ["Harian", "-daily", 850],
];

const Terhubung = ({ scene, t }) => {
  const root = `baca-${new Date().getFullYear()}`;
  const [rootAt, ...childAt] = BEATS.chainCards;
  return (
    <>
      <SideCopy scene={scene} t={t} width={600} size={80} />
      <DndContext>
        <Zoom x={770} y={250} width={270} height={400} scale={1.7} p={progress(t, rootAt, 0.6)}>
          <LevelCard label="Tahunan" id={root} />
        </Zoom>
        <svg
          className="absolute inset-0 text-lime-300/50"
          width={WIDTH}
          height={HEIGHT}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        >
          {CHILD_LEVELS.map(([label, , y], i) => {
            const p = progress(t, childAt[i] - 0.3, 0.45, easeInOut);
            return (
              p > 0 && (
                <path
                  key={label}
                  d={`M1229 480 H1290 V${y} H1345`}
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset={1 - p}
                />
              )
            );
          })}
        </svg>
        {CHILD_LEVELS.map(([label, suffix], i) => (
          <Zoom key={label} x={1345} y={110 + i * 310} width={270} height={150} scale={1.7} p={progress(t, childAt[i], 0.6)} distance={50}>
            <LevelCard label={label} id={`${root}${suffix}`} />
          </Zoom>
        ))}
      </DndContext>
    </>
  );
};

const Setahun = ({ scene, t }) => {
  const board = useMemo(() => <GoalList onEdit={() => {}} />, []);
  const pan = progress(t, 0.8, 2.8, easeInOut) * 800;
  return (
    <>
      {/* Kolom Inbox yang kosong sengaja terpotong di kiri */}
      <div className="absolute left-[740px] right-0 inset-y-0 overflow-hidden">
        <Zoom x={-405} y={60 - pan} width={1180} height={1000} scale={1.3} p={progress(t, 0.25, 0.8)} distance={160}>
          {board}
        </Zoom>
      </div>
      <SideCopy scene={scene} t={t} width={560} size={84} />
    </>
  );
};

const Fokus = ({ scene, t }) => {
  const goal = useGoal("d-desain");
  const card = useMemo(() => goal && <GoalCard goal={goal} />, [goal]);
  const timer = useMemo(() => <PomodoroTimer />, []);
  const p = progress(t, BEATS.timerIn, 0.7);
  return (
    <>
      <SideCopy scene={scene} t={t} width={700} size={92} />
      {/* PomodoroTimer memakai position: fixed; transform di Zoom menahannya di sini */}
      <Zoom x={1000} y={330} width={384} height={330} scale={2.05} p={p} distance={-180}>
        {timer}
      </Zoom>
      <DndContext>
        <Zoom x={890} y={110} width={330} height={150} scale={1.6} p={progress(t, 0.3, 0.7)}>
          {card}
        </Zoom>
      </DndContext>
    </>
  );
};

const Rutinitas = ({ scene, t }) => {
  const view = useMemo(() => <DailyRoutine />, []);
  return (
    <>
      <Zoom x={620} y={50} width={1190} height={900} scale={1} p={progress(t, 0.25, 0.8)} distance={140}>
        {view}
      </Zoom>
      <SideCopy scene={scene} t={t} width={500} size={72} />
    </>
  );
};

const Rekap = ({ scene, t }) => {
  const ref = useRef(null);
  const ready = useRef(false);
  const view = useMemo(() => <PomodoroSummary />, []);

  // Bar kategori memanjang dari nol ke lebar aslinya
  useLayoutEffect(() => {
    if (!ready.current) return;
    const p = progress(t, BEATS.recapCount, 1.4);
    ref.current.querySelectorAll('[style*="width"]').forEach((bar) => {
      bar.dataset.full ||= bar.style.width;
      bar.style.width = `${parseFloat(bar.dataset.full) * p}%`;
    });
    // Input bulan bawaan browser memakai bahasa Chrome, jadi ditulis ulang
    const month = ref.current.querySelector('input[type="month"], input[data-month]');
    if (month) {
      month.dataset.month = "true";
      month.type = "text";
      month.value = new Date().toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric",
      });
    }
  });
  useLayoutEffect(() => {
    // Mode rekap adalah state internal komponen, jadi dipilih lewat tombol aslinya
    [...ref.current.querySelectorAll("button")]
      .find((b) => b.textContent.trim() === "Bulanan")
      ?.click();
    ready.current = true;
  }, []);

  return (
    <>
      <Zoom x={640} y={110} width={1080} height={800} scale={1.13} p={progress(t, 0.2, 0.7)} distance={140}>
        <div ref={ref}>{view}</div>
      </Zoom>
      <SideCopy scene={scene} t={t} width={500} size={80} />
    </>
  );
};

const Ajakan = ({ scene, t }) => (
  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
    <div className="flex items-center gap-6 mb-12" style={rise(progress(t, 0.05, 0.6), 60)}>
      <img src="/favicon/favicon.svg" alt="" className="w-24 h-24 rounded-3xl" />
      <span className="app-title text-6xl font-black tracking-tight text-white">
        Reminderkuh
      </span>
    </div>
    <Copy scene={scene} t={t} size={132} at={0.2} gap={0.15} />
    <span
      className="mt-14 inline-flex items-center gap-5 rounded-[36px] bg-lime-300 px-14 py-8 text-4xl font-black text-black"
      style={rise(progress(t, BEATS.outroButton, 0.6), 60)}
    >
      {LANDING_CONTENT.id.cta.button} <ArrowRight size={40} />
    </span>
    <span
      className="mt-9 text-4xl font-bold text-white"
      style={rise(progress(t, BEATS.outroButton + 0.2, 0.6), 40)}
    >
      {SITE}
    </span>
  </div>
);

const VIEWS = {
  masalah: Masalah,
  tentukan: withIcon(TargetIcon),
  petakan: withIcon(MapIcon),
  konsisten: withIcon(StepsIcon),
  contoh: withIcon(OpenBook),
  pecahan: Pecahan,
  hero: Hero,
  terhubung: Terhubung,
  setahun: Setahun,
  fokus: Fokus,
  rutinitas: Rutinitas,
  rekap: Rekap,
  ajakan: Ajakan,
};

export const SceneFrame = React.memo(({ scene, t, active }) => {
  const View = VIEWS[scene.id];
  const isLast = scene.id === "ajakan";
  const exit = isLast ? 0 : progress(t, scene.seconds - 0.25, 0.25, (x) => x * x);
  return (
    <div
      className="absolute inset-0"
      style={{
        visibility: active ? "visible" : "hidden",
        opacity: 1 - exit,
        transform: exit ? `translateY(${exit * -50}px)` : undefined,
      }}
    >
      <View scene={scene} t={t} />
    </div>
  );
});

export const Backdrop = ({ time }) => (
  <>
    <GridPattern
      width={80}
      height={80}
      strokeDasharray="4 4"
      className="[mask-image:linear-gradient(to_bottom,white,transparent_85%)] opacity-40"
    />
    <div
      className="absolute -top-40 left-1/4 w-[800px] h-[420px] bg-lime-300/10 blur-[150px] rounded-full"
      style={{ transform: `translateX(${Math.sin(time / 5) * 260}px)` }}
    />
  </>
);
