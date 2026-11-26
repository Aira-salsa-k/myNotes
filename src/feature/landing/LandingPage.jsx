import React from "react";
import {
  ArrowRight,
  BarChart3,
  Bell,
  ChevronDown,
  Moon,
  Repeat,
  Sparkles,
  Sun,
  Target,
  Timer,
} from "lucide-react";
import { useLanguageStore } from "../bookshelf/stores/useLanguageStore";
import { useThemeStore } from "../bookshelf/stores/useThemeStore";
import { GridPattern } from "../../components/ui/grid-pattern";
import { Footer } from "../../components/ui/footer";
import { LANDING_CONTENT } from "./landingContent";

// Urutan mengikuti daftar fitur di landingContent
const FEATURE_ICONS = [Target, Bell, Timer, Repeat, BarChart3, Sparkles];

const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-lime-300 text-black text-sm font-bold hover:bg-lime-400 transition-all shadow-lg shadow-lime-300/20";
const ICON_BUTTON =
  "h-11 min-w-11 px-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-lime-300/10 hover:border-lime-300/30 flex items-center justify-center text-xs font-black text-lime-300 transition-all";
const CARD = "rounded-3xl bg-white/[0.02] border border-white/5";

const SectionTitle = ({ children }) => (
  <h2 className="text-2xl md:text-3xl font-black text-white text-center text-balance mb-10">
    {children}
  </h2>
);

export const LandingPage = ({ onLogin, onRegister }) => {
  const { language, toggleLanguage } = useLanguageStore();
  const { theme, toggleTheme } = useThemeStore();
  const content = LANDING_CONTENT[language] || LANDING_CONTENT.id;
  const { nav, hero, preview, cta } = content;

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-white relative overflow-x-clip selection:bg-lime-500/30">
      <div className="absolute inset-x-0 top-0 h-[700px] pointer-events-none overflow-hidden">
        <GridPattern
          width={60}
          height={60}
          strokeDasharray="4 4"
          className="[mask-image:linear-gradient(to_bottom,white,transparent)] opacity-55"
        />
        <div className="absolute top-0 left-0 -translate-x-1/3 -translate-y-1/3 w-[400px] h-[250px] bg-gradient-to-tr from-lime-500 via-lime-300 to-white opacity-15 blur-[70px] rounded-[40%]" />
        <div className="absolute top-1/3 right-0 translate-x-1/2 w-[250px] h-[250px] bg-lime-300 opacity-10 blur-[80px] rounded-full" />
      </div>

      <header className="sticky top-0 z-40 bg-[#0b0b0b]/60 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-6xl mx-auto px-5 py-4 flex items-center justify-between gap-3">
          <a href="#top" className="flex items-center gap-2 min-w-0">
            <img className="h-9" src="/web-app-manifest-512x512.png" alt="" />
            <span className="hidden sm:inline text-lg font-black text-white">
              Reminder<span className="text-lime-300">kuh</span>
            </span>
          </a>
          <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-gray-400">
            <a href="#features" className="hover:text-lime-300">{nav.features}</a>
            <a href="#how" className="hover:text-lime-300">{nav.how}</a>
            <a href="#faq" className="hover:text-lime-300">{nav.faq}</a>
          </nav>
          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleTheme} aria-label="Toggle theme" className={ICON_BUTTON}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button type="button" onClick={toggleLanguage} aria-label="Toggle language" className={ICON_BUTTON}>
              {language === "id" ? "ID" : "EN"}
            </button>
            <button type="button" onClick={onLogin} className={PRIMARY_BUTTON}>
              {nav.login}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 max-w-6xl mx-auto px-5">
        <section className="py-16 md:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-center lg:text-left">
            <span className="inline-block px-4 py-2 rounded-full bg-lime-300/10 border border-lime-300/20 text-[10px] font-black text-lime-300 uppercase tracking-widest">
              {hero.badge}
            </span>
            <h1 className="mt-6 text-4xl md:text-6xl font-black tracking-tight leading-tight text-white">
              {hero.title}
              <br />
              <span className="text-lime-300">{hero.highlight}</span>
            </h1>
            <p className="mt-5 text-base text-gray-400 leading-relaxed max-w-lg mx-auto lg:mx-0">
              {hero.desc}
            </p>
            <div className="mt-8 flex flex-wrap gap-3 justify-center lg:justify-start">
              <button type="button" onClick={onRegister} className={PRIMARY_BUTTON}>
                {hero.primary} <ArrowRight size={16} />
              </button>
              <a href="#features" className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-sm font-bold text-white hover:bg-white/10 transition-all">
                {hero.secondary}
              </a>
            </div>
          </div>

          <div className="rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl p-5 md:p-6 shadow-2xl">
            <p className="text-[10px] font-black text-lime-300 uppercase tracking-widest mb-4">
              {preview.title}
            </p>
            <ol className="flex flex-col gap-3">
              {preview.levels.map(([level, goal], index) => (
                <li
                  key={level}
                  className="rounded-2xl bg-white/5 border border-white/10 p-4"
                  style={{ marginLeft: `${index * 6}%` }}
                >
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                    {level}
                  </span>
                  <p className="text-sm font-bold text-white">{goal}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="features" className="py-16 scroll-mt-20">
          <SectionTitle>{content.featuresTitle}</SectionTitle>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {content.features.map(([title, desc], index) => {
              const Icon = FEATURE_ICONS[index];
              return (
                <article key={title} className={`${CARD} p-6 hover:border-lime-300/30 transition-all`}>
                  <div className="w-11 h-11 rounded-2xl bg-lime-300/10 text-lime-300 flex items-center justify-center">
                    <Icon size={20} />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">{title}</h3>
                  <p className="mt-2 text-sm text-gray-400 leading-relaxed">{desc}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="how" className="py-16 scroll-mt-20">
          <SectionTitle>{content.howTitle}</SectionTitle>
          <ol className="grid md:grid-cols-3 gap-4">
            {content.steps.map(([title, desc], index) => (
              <li key={title} className={`${CARD} p-6`}>
                <span className="text-4xl font-black text-lime-300">0{index + 1}</span>
                <h3 className="mt-3 text-base font-bold text-white">{title}</h3>
                <p className="mt-2 text-sm text-gray-400 leading-relaxed">{desc}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="faq" className="py-16 max-w-2xl mx-auto scroll-mt-20">
          <SectionTitle>{content.faqTitle}</SectionTitle>
          <div className="flex flex-col gap-3">
            {content.faqs.map(([question, answer]) => (
              <details key={question} className={`${CARD} group p-5`}>
                <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-sm font-bold text-white">
                  {question}
                  <ChevronDown size={16} className="shrink-0 text-lime-300 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm text-gray-400 leading-relaxed">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-8 rounded-3xl bg-lime-300/10 border border-lime-300/20 px-6 py-14 text-center">
          <h2 className="text-2xl md:text-3xl font-black text-white">{cta.title}</h2>
          <p className="mt-3 text-sm text-gray-400">{cta.desc}</p>
          <button type="button" onClick={onRegister} className={`${PRIMARY_BUTTON} mt-7`}>
            {cta.button} <ArrowRight size={16} />
          </button>
        </section>
      </main>

      <Footer />
    </div>
  );
};
