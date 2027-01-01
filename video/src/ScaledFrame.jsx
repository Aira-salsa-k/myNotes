import React, { useEffect, useRef, useState } from "react";
import { HEIGHT, WIDTH } from "./scenes";

/** Iframe 1920×1080 yang diperkecil, supaya breakpoint mengikuti ukuran video. */
export const ScaledFrame = ({ ref, src, title }) => {
  const box = useRef(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setScale(entry.contentRect.width / WIDTH)
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className="relative w-full aspect-video overflow-hidden">
      <iframe
        ref={ref}
        src={src}
        title={title}
        tabIndex={-1}
        className="absolute top-0 left-0 origin-top-left pointer-events-none border-0"
        style={{ width: WIDTH, height: HEIGHT, transform: `scale(${scale})` }}
      />
    </div>
  );
};
