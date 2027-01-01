import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

// Khusus `npm run demo`: geser jam browser ke VITE_DEMO_DATE sebelum app dimuat,
// supaya semua "hari ini" mengikuti tanggal demo. Jam tetap berjalan normal.
const demoClock = (dateKey) => ({
  name: "demo-clock",
  apply: "serve",
  transformIndexHtml: () => [
    {
      tag: "script",
      injectTo: "head-prepend",
      children: `(() => {
  const RealDate = Date;
  const [y, m, d] = ${JSON.stringify(dateKey)}.split("-").map(Number);
  const target = new RealDate();
  target.setFullYear(y, m - 1, d);
  const offset = target.getTime() - RealDate.now();
  const now = () => RealDate.now() + offset;
  window.Date = new Proxy(RealDate, {
    construct: (T, args, self) =>
      Reflect.construct(T, args.length ? args : [now()], self),
    apply: () => new RealDate(now()).toString(),
    get: (T, key) => (key === "now" ? now : Reflect.get(T, key)),
  });
})();`,
    },
  ],
});

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const demoDate =
    mode === "demo" ? loadEnv(mode, import.meta.dirname).VITE_DEMO_DATE : "";
  return {
    plugins: [react(), tailwindcss(), ...(demoDate ? [demoClock(demoDate)] : [])],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
  };
});
