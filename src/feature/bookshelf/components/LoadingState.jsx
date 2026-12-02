import React from "react";

export const LoadingState = ({ message = "loading", fullScreen = false }) => {
  return (
    <div
      className={`w-full flex flex-col items-center justify-center py-20 gap-4 ${
        fullScreen
          ? "fixed inset-0 z-[100] bg-[#141416]/80 backdrop-blur-sm"
          : ""
      }`}
    >
      <div className="relative flex items-center justify-center p-1">
        {/* Soft Breathing Ambient Glow */}
        <div className="absolute -inset-3 rounded-full bg-lime-300/15 blur-xl animate-pulse pointer-events-none" />

        {/* Single Sleek Spinning Ring */}
        <div className="absolute inset-0 rounded-full border-[2.5px] border-white/10 border-t-lime-300 border-r-lime-300/35 animate-[spin_1.2s_cubic-bezier(0.4,0,0.2,1)_infinite]" />

        {/* Circular Padded Logo Matching Background */}
        <div className="relative p-3.5 rounded-full bg-[#141416] shadow-[0_0_24px_-6px_rgba(190,242,100,0.25)]">
          <img
            src="/favicon/favicon.svg"
            alt="Reminderkuh"
            className="w-10 h-10 rounded-full animate-pulse"
          />
        </div>
      </div>

      <div className="flex flex-col items-center">
        <span className="text-gray-400 text-xs font-bold text-center max-w-[140px] leading-snug tracking-normal animate-pulse">
          {message}
        </span>
      </div>
    </div>
  );
};
