import React, { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Moon,
  Sun,
  Target,
  Timer,
  TrendingUp,
} from "lucide-react";
import { useLanguageStore } from "../bookshelf/stores/useLanguageStore";
import { useThemeStore } from "../bookshelf/stores/useThemeStore";
import { GridPattern } from "../../components/ui/grid-pattern";
import { Footer } from "../../components/ui/footer";
import { LANDING_CONTENT } from "./landingContent";
import { HeroGoalPreview } from "./components/HeroGoalPreview";
import { FeatureBento } from "./components/FeatureBento";
import { HeroMeshShader } from "./components/HeroMeshShader";

const STEP_ICONS = [Target, Timer, TrendingUp];

const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-lime-300 text-black text-sm font-bold hover:bg-lime-400 transition-all shadow-lg shadow-lime-300/15 cursor-pointer";
const SECONDARY_NAV_BUTTON =
  "inline-flex items-center justify-center px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs sm:text-sm font-bold text-gray-200 hover:text-white hover:bg-white/10 hover:border-lime-300/20 hover:shadow-[0_0_16px_-8px_rgba(190,242,100,0.12)] transition-all cursor-pointer";
const ICON_BUTTON =
  "h-10 min-w-10 px-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-lime-300/10 hover:border-lime-300/20 hover:shadow-[0_0_16px_-8px_rgba(190,242,100,0.12)] flex items-center justify-center text-xs font-black text-lime-300 transition-all cursor-pointer";
const CARD =
  "rounded-3xl bg-white/[0.02] border border-white/10 hover:border-white/15 hover:shadow-[0_0_20px_-8px_rgba(255,255,255,0.04)] transition-all duration-300";

const SectionHeading = ({ eyebrow, title }) => (
  <div className="text-center max-w-2xl mx-auto mb-12">
    {eyebrow && (
      <span className="inline-block text-xs font-bold text-lime-300 mb-2.5">
        {eyebrow}
      </span>
    )}
    <h2 className="text-2xl md:text-4xl font-black text-white tracking-tight text-balance">
      {title}
    </h2>
  </div>
);

export const LandingPage = ({ onLogin, onRegister }) => {
  const { language, toggleLanguage } = useLanguageStore();
  const { theme, toggleTheme } = useThemeStore();
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const content = LANDING_CONTENT[language] || LANDING_CONTENT.id;
  const { nav, hero, preview, bento, cta } = content;

  const handleSmoothAnchor = (e, targetId) => {
    e.preventDefault();
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0f] text-white relative overflow-x-clip selection:bg-lime-500/30 animate-smooth-enter">
      {/* Subtle Ambient Background */}
      <div className="absolute inset-x-0 top-0 h-[760px] pointer-events-none overflow-hidden">
        <GridPattern
          width={60}
          height={60}
          strokeDasharray="4 4"
          className="[mask-image:linear-gradient(to_bottom,white,transparent_85%)] opacity-40"
        />
        <div className="absolute -top-24 left-1/4 w-[420px] h-[260px] bg-lime-300/10 blur-[110px] rounded-full" />
        <div className="absolute top-40 right-0 translate-x-1/3 w-[300px] h-[300px] bg-lime-400/10 blur-[110px] rounded-full" />
      </div>

      {/* Minimal Sticky Navigation */}
      <header className="sticky top-0 z-40 bg-[#0d0d0f]/75 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-6xl mx-auto px-5 py-4 flex items-center justify-between gap-3">
          <a href="#top" className="flex items-center gap-2.5 min-w-0">
            <img
              className="h-8 w-8 rounded-lg"
              src="/favicon/favicon.svg"
              alt="Reminderkuh"
            />
            <span className="hidden sm:inline text-lg font-black text-neutral-100/80 tracking-tight">
              Reminderkuh
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-gray-400">
            <a
              href="#features"
              onClick={(e) => handleSmoothAnchor(e, "features")}
              className="hover:text-lime-300 transition-colors"
            >
              {nav.features}
            </a>
            <a
              href="#how"
              onClick={(e) => handleSmoothAnchor(e, "how")}
              className="hover:text-lime-300 transition-colors"
            >
              {nav.how}
            </a>
            <a
              href="#faq"
              onClick={(e) => handleSmoothAnchor(e, "faq")}
              className="hover:text-lime-300 transition-colors"
            >
              {nav.faq}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className={ICON_BUTTON}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Toggle language"
              className={ICON_BUTTON}
            >
              {language === "id" ? "ID" : "EN"}
            </button>
            <button
              type="button"
              onClick={onLogin}
              className={SECONDARY_NAV_BUTTON}
            >
              {nav.login}
            </button>
            <button
              type="button"
              onClick={onRegister}
              className={`${PRIMARY_BUTTON} py-2.5 px-4 sm:px-5 text-xs sm:text-sm`}
            >
              {nav.register}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 max-w-6xl mx-auto px-5">
        {/* Hero Section */}
        <section className="py-16 md:py-24 grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div className="lg:col-span-6 text-center lg:text-left">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-lime-300/10 border border-lime-300/20 text-[10px] font-black text-lime-300 uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-lime-300 animate-pulse" />
              {hero.badge}
            </span>

            <h1 className="mt-6 text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-[1.08] text-white">
              {hero.title}
              <br />
              <span className="text-lime-300">{hero.highlight}</span>
            </h1>

            <p className="mt-5 text-base text-gray-400 leading-relaxed max-w-lg mx-auto lg:mx-0">
              {hero.desc}
            </p>

            <div className="mt-8 flex flex-wrap gap-3 justify-center lg:justify-start">
              <button
                type="button"
                onClick={onRegister}
                className={PRIMARY_BUTTON}
              >
                {hero.primary} <ArrowRight size={16} />
              </button>
              <a
                href="#features"
                onClick={(e) => handleSmoothAnchor(e, "features")}
                className="inline-flex items-center justify-center px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-sm font-bold text-white hover:bg-white/10 hover:border-white/20 transition-all"
              >
                {hero.secondary}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroGoalPreview key={language} preview={preview} />
          </div>
        </section>

        {/* Feature Bento Grid */}
        <section id="features" className="py-20 scroll-mt-20">
          <SectionHeading
            eyebrow={content.featuresEyebrow}
            title={content.featuresTitle}
          />
          <FeatureBento bento={bento} />
        </section>

        {/* How It Works with Corner WebGL Blending Glow & Hidden Grid */}
        <section id="how" className="relative py-24 scroll-mt-20">
          {theme === "dark" ? (
            <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-screen -z-10 overflow-hidden [mask-image:radial-gradient(ellipse_40%_70%_at_0%_42%,black_0%,transparent_72%),radial-gradient(ellipse_40%_70%_at_100%_62%,black_0%,transparent_72%)] mix-blend-screen">
              {/* Isolated compositing layer: soft ambient fill + refined grid strokes multiplied by WebGL shader */}
              <div className="relative w-full h-full isolate bg-black">
                <div className="absolute inset-0 bg-white/[0.14]" />
                <GridPattern
                  width={48}
                  height={48}
                  strokeDasharray="3 3"
                  className="fill-transparent stroke-white/55"
                />
                <HeroMeshShader
                  theme={theme}
                  className="absolute inset-0 w-full h-full block mix-blend-multiply"
                />
              </div>
            </div>
          ) : (
            // Light mode: the black compositing layer above turns into grey
            // smudges on a light page, so use soft lime corner glows instead.
            <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-screen -z-10 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_75%,transparent)]">
              <div className="absolute top-[22%] -left-32 w-[520px] h-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(190,242,100,0.45),rgba(217,249,157,0.18)_55%,transparent)] blur-2xl" />
              <div className="absolute top-[32%] -right-32 w-[520px] h-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(163,230,53,0.35),rgba(217,249,157,0.15)_55%,transparent)] blur-2xl" />
            </div>
          )}

          <SectionHeading
            eyebrow={content.howEyebrow}
            title={content.howTitle}
          />
          <ol className="relative grid md:grid-cols-3 gap-5">
            {content.steps.map(([title, desc], index) => {
              const Icon = STEP_ICONS[index];
              return (
                <li
                  key={title}
                  className={`${CARD} bg-[#0d0d0f]/70 backdrop-blur-xl p-6 relative flex flex-col gap-4`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-lime-300/10 border border-lime-300/20 text-lime-300 flex items-center justify-center">
                      <Icon size={19} />
                    </div>
                    <span className="text-xs font-black text-gray-500 tracking-widest">
                      0{index + 1}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-black text-white tracking-tight">
                      {title}
                    </h3>
                    <p className="mt-2 text-sm text-gray-400 leading-relaxed">
                      {desc}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Smooth Animated FAQ Accordion */}
        <section id="faq" className="py-20 max-w-2xl mx-auto scroll-mt-20">
          <SectionHeading title={content.faqTitle} />
          <div className="flex flex-col gap-3">
            {content.faqs.map(([question, answer], idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={question}
                  className={`${CARD} overflow-hidden ${
                    isOpen ? "border-lime-300/25" : ""
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    className="w-full p-5 flex items-center justify-between gap-3 text-left text-sm font-bold text-white cursor-pointer"
                  >
                    <span>{question}</span>
                    <ChevronDown
                      size={16}
                      className={`shrink-0 text-lime-300 transition-transform duration-300 ease-out ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 pb-5 pt-3 border-t border-white/5 text-sm text-gray-400 leading-relaxed">
                        {answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Clean Final CTA */}
        <section className="mt-8 relative overflow-hidden rounded-3xl bg-white/[0.02] border border-lime-300/25 px-6 py-16 text-center">
          <GridPattern
            width={50}
            height={50}
            strokeDasharray="3 3"
            className="[mask-image:linear-gradient(to_right,white,transparent_25%,transparent_75%,white)] opacity-35"
          />
          <div className="relative z-10 max-w-xl mx-auto">
            <h2 className="text-2xl md:text-4xl font-black text-white tracking-tight text-balance">
              {cta.title}
            </h2>
            <p className="mt-3 text-sm md:text-base text-gray-400">{cta.desc}</p>
            <button
              type="button"
              onClick={onRegister}
              className={`${PRIMARY_BUTTON} mt-8`}
            >
              {cta.button} <ArrowRight size={16} />
            </button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
