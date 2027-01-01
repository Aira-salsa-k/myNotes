import React from "react";
import { ArrowUpRight, CalendarCheck, CalendarDays, Repeat } from "lucide-react";
import { useLanguageStore } from "../stores/useLanguageStore";
import { getProgressOpacity } from "../utils/progress";

const RING_RADIUS = 20;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** Busur sepanjang persennya dengan ujung bulat, dipakai sebagai cetakan gradasi. */
const getArcMask = (percent) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="${RING_RADIUS}" fill="none" stroke="black" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${RING_LENGTH}" stroke-dashoffset="${RING_LENGTH * (1 - percent / 100)}" transform="rotate(-90 24 24)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat`;
};

const FULL_RING_MASK = getArcMask(100);

const Ring = ({ percent }) => {
  const mask = getArcMask(percent);
  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-white/10"
        style={{ mask: FULL_RING_MASK, WebkitMask: FULL_RING_MASK }}
      />
      {percent > 0 && (
        // Mulai sedikit sebelum jam 12 supaya ujung awal yang bulat ikut redup
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-conic-345 from-lime-500/30 via-lime-500/70 to-lime-300"
          style={{ mask, WebkitMask: mask }}
        />
      )}
      <span className="relative text-sm font-black tabular-nums text-white">{percent}%</span>
    </div>
  );
};

/** Dibulatkan, tapi 0% dan 100% hanya untuk yang benar-benar kosong atau penuh. */
const toPercent = (done, total) => {
  if (!done || !total) return 0;
  if (done >= total) return 100;
  return Math.min(99, Math.max(1, Math.round((done / total) * 100)));
};

const Stat = ({ icon, label, done, total, isLink = false }) => {
  const percent = toPercent(done, total);
  return (
    <>
      <span className="flex items-center gap-2 text-xs">
        <span className="shrink-0 text-lime-300">{icon}</span>
        <span className="min-w-0 flex-1 truncate font-medium text-gray-400">{label}</span>
        <span className="tabular-nums text-gray-500">
          <strong className="font-bold text-white">{done}</strong>/{total}
        </span>
        {isLink && <ArrowUpRight size={13} className="-ml-1 shrink-0 text-lime-300" />}
      </span>
      <span className="mt-1 flex items-center gap-2">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
          <span
            className="block h-full rounded-full bg-lime-300 transition-all duration-500"
            style={{ width: `${percent}%`, opacity: getProgressOpacity(percent) }}
          />
        </span>
        <span className="w-8 shrink-0 text-right text-[11px] font-bold tabular-nums text-gray-400">
          {percent}%
        </span>
      </span>
    </>
  );
};

/** Rincian kartu tahunan terkoneksi: lingkaran progres bulanan, lalu minggu, hari, dan rutinitas. */
export const ChainProgress = ({ progress, onOpenRoutine }) => {
  const { t } = useLanguageStore();
  const { monthlyTotal, monthlyCompleted, monthlyPercent, weekly, daily, linkedRoutine } = progress;

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="mt-2 flex flex-col gap-3 border-t border-white/5 pb-1.5 pt-3 jakarta-text"
    >
      {monthlyTotal > 0 && (
        <div className="mb-1 flex items-center gap-3.5">
          <Ring percent={monthlyPercent} />
          <p className="text-xs font-medium text-gray-400">
            <strong className="mb-0.5 block text-base font-bold leading-tight text-white">
              {monthlyCompleted} {t("sidebar.of")} {monthlyTotal}
            </strong>
            {t("goal.chain_months_done")}
          </p>
        </div>
      )}

      {weekly && (
        <div>
          <Stat icon={<CalendarDays size={14} />} label={t("goal.chain_weeks_done")} {...weekly} />
        </div>
      )}
      {daily && (
        <div>
          <Stat icon={<CalendarCheck size={14} />} label={t("goal.chain_days_done")} {...daily} />
        </div>
      )}
      {linkedRoutine && (
        <button
          type="button"
          onClick={onOpenRoutine}
          title={linkedRoutine.title}
          className="-mx-2 -my-1.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-lime-300/10"
        >
          <Stat
            icon={<Repeat size={14} />}
            label={t("goal.chain_routine_month")}
            done={linkedRoutine.monthDone}
            total={linkedRoutine.monthTotal}
            isLink
          />
        </button>
      )}
    </div>
  );
};
