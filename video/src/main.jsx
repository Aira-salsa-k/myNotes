import React from "react";
import { createRoot } from "react-dom/client";
import "../../src/index.css";
import "../../src/App.css";
import { TIMELINE } from "./scenes";
import { Film } from "./Film";
import { Storyboard } from "./Storyboard";
import { fillStores } from "./demoStores";

// ?film = seluruh animasi, ?scene=<id> = satu adegan diam, kosong = halaman tinjauan
const params = new URLSearchParams(window.location.search);
const scene = TIMELINE.find((s) => s.id === params.get("scene"));
const isFilm = Boolean(scene) || params.has("film");
if (isFilm) fillStores();

createRoot(document.getElementById("root")).render(
  isFilm ? <Film only={scene} /> : <Storyboard />
);
