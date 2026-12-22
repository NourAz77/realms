"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { UI, type Realm } from "@/lib/chronicle/palette";
import { catalog, conversation, townName } from "@/lib/chronicle/game/dialogue";
import { liveEntities, MAPS } from "@/lib/chronicle/game/maps";
import { canStand, exitAt, faceToward, findTarget } from "@/lib/chronicle/game/physics";
import { buildStatic, drawFrame, type Dir } from "@/lib/chronicle/game/render";
import { isMuted, reshuffle, setMuted, setSfxRealm, sfx, startMusic } from "@/lib/chronicle/game/sfx";
import { EMPTY_SAVE, type Action, type Conversation, type GameData, type GameId, type SaveState } from "@/lib/chronicle/game/types";
import { feats as readFeats, GAMES } from "@/lib/chronicle/game/minigames";
import { MINIGAMES } from "./minigames";
import { TOWN_ORDER, type Entity, type MapId, type TownId } from "@/lib/chronicle/game/world";
import dynamic from "next/dynamic";

// the Arena brawl loads only when it starts
const Brawl = dynamic(() => import("./brawl").then((m) => m.Brawl), { ssr: false });
import { Achievements, DialogueBox, EclipseWarning, Journal, Menu, TouchControls, type MenuItem } from "./ui";
import { ACHIEVEMENTS, unlocked } from "@/lib/chronicle/game/achievements";
import { drawFairy, drawParticles, drawPortrait, FAIRY_LINES, FairyFollower, PORTRAIT_H, PORTRAIT_W, type FairyVersion } from "@/lib/chronicle/fairy";
import { safaVersion } from "@/lib/chronicle/game/safa";
import { hasAshenConsent } from "@/lib/chronicle/consent";

const SAVE_KEY = "chronicle-save-v1";
const SPEED = 66; // art px per second
const FADE_MS = 260;

const KEY_DIR: Record<string, Dir> = {
  ArrowUp: "up",
  w: "up",
  W: "up",
  ArrowDown: "down",
  s: "down",
  S: "down",
  ArrowLeft: "left",
  a: "left",
  A: "left",
  ArrowRight: "right",
  d: "right",
  D: "right",
};

function loadSave(): SaveState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return EMPTY_SAVE;
    const s = JSON.parse(raw) as Partial<SaveState>;
    const map = s.map && s.map in MAPS ? s.map : "overworld";
    const spawn = s.spawn && MAPS[map].spawns[s.spawn] ? s.spawn : map === "overworld" ? "start" : "gate";
    return {
      realm: s.realm === "ashen" ? "ashen" : "gilded",
      hood: !!s.hood,
      journal: Array.isArray(s.journal) ? s.journal : [],
      items: Array.isArray(s.items) ? s.items : [],
      flags: s.flags && typeof s.flags === "object" ? s.flags : {},
      visited: Array.isArray(s.visited) ? s.visited : [],
      map,
      spawn,
    };
  } catch {
    return EMPTY_SAVE;
  }
}

function useMedia(query: string) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(query);
    const f = () => setOn(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, [query]);
  return on;
}

/** Safa's face in her dialogue box, wings breathing behind her */
function SafaPortrait({ v, realm, reduced }: { v: FairyVersion; realm: Realm; reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const bg = realm === "gilded" ? "#2a1f3d" : "#0d0b0a";
    if (reduced) {
      drawPortrait(ctx, v, 0, true, bg);
      return;
    }
    let raf = 0;
    const loop = (t: number) => {
      drawPortrait(ctx, v, t, false, bg);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [v, realm, reduced]);
  return (
    <canvas
      ref={ref}
      width={PORTRAIT_W}
      height={PORTRAIT_H}
      className="h-[78px] w-24 rounded-sm md:h-[104px] md:w-32"
      style={{ imageRendering: "pixelated" }}
      aria-label={`Safa, ${v.name.replace(/^[A-E] · /, "")}`}
    />
  );
}

export function ChronicleGame({ data }: { data: GameData }) {
  const cat = useMemo(() => catalog(data), [data]);
  const totalEntries = Object.keys(cat.journal).length;
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const coarse = useMedia("(pointer: coarse)");

  const [save, setSave] = useState<SaveState>(EMPTY_SAVE);
  const [loaded, setLoaded] = useState(false);
  const saveRef = useRef(save);
  saveRef.current = save;

  const [mapId, setMapId] = useState<MapId>("overworld");
  const mapRef = useRef<MapId>("overworld");
  const entities = useMemo(() => {
    const out = {} as Record<MapId, Entity[]>;
    for (const id of Object.keys(MAPS) as MapId[]) out[id] = liveEntities(MAPS[id], data);
    return out;
  }, [data]);
  const entsRef = useRef(entities);
  entsRef.current = entities;

  const [conv, setConv] = useState<Conversation | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [warning, setWarning] = useState<false | "switch" | "returning">(false);
  const [brawl, setBrawl] = useState(false);
  const [playing, setPlaying] = useState<GameId | null>(null);
  const [eclipse, setEclipse] = useState<Realm | null>(null);
  const [fade, setFade] = useState(false);
  const [titleKey, setTitleKey] = useState(0);
  const [toasts, setToasts] = useState<Array<{ id: number; text: string }>>([]);
  const [hint, setHint] = useState(true);
  const [achOpen, setAchOpen] = useState(false);
  // Safa, the Guardian Light: Rose Ember (new trial) unless the test page swaps her
  const safaRef = useRef<FairyVersion | null>(null);
  useEffect(() => {
    safaRef.current = safaVersion();
  }, []);
  const safaLine = useRef(-1);
  const [soundOn, setSoundOn] = useState(true);
  useEffect(() => setSoundOn(!isMuted()), []);
  useEffect(() => setSfxRealm(save.realm), [save.realm]);
  useEffect(() => startMusic(), []);
  // auto-travel: the hero walks the road on their own, one chapter at a time
  const [touring, setTouring] = useState<number | null>(null);
  const tourRef = useRef<{ i: number; walk: { x0: number; y0: number; x1: number; y1: number; t0: number; dur: number; talk: string } | null; waiting: boolean } | null>(null);

  const blocked = !!conv || journalOpen || menuOpen || achOpen || warning || brawl || !!playing || !!eclipse || fade;
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;
  // a trial or the brawl covers the whole screen: skip drawing the world under it
  const coveredRef = useRef(false);
  coveredRef.current = brawl || !!playing;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const traveling = useRef(false);

  // world state lives in refs so the render loop never re-renders React
  const start = MAPS.overworld.spawns.start;
  const hero = useRef({ x: start.x, y: start.y, dir: start.dir as Dir, frame: 0, anim: 0 });
  const keys = useRef(new Set<Dir>());
  const target = useRef<Entity | null>(null);
  // keyed by the map object itself, so editing a map file (hot reload) redraws its floor instead of reusing the old picture
  const statics = useRef(new WeakMap<object, Partial<Record<string, HTMLCanvasElement>>>());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ w: 256, h: 160, scale: 4 });
  const viewRef = useRef(view);
  viewRef.current = view;

  const level = Math.max(1, ...save.visited.map((id) => data.towns[id as TownId]?.level ?? 1));
  const found = save.journal.filter((id) => cat.journal[id]);

  /* --------------------------- save ---------------------------- */
  useEffect(() => {
    const loaded = loadSave();
    // never open straight into the gore: a save left in the Ashen Realm wakes in the light and asks first
    const back = loaded.realm === "ashen" && !hasAshenConsent();
    const s = back ? { ...loaded, realm: "gilded" as const } : loaded;
    setSave(s);
    if (back) setWarning("returning");
    const sp = MAPS[s.map].spawns[s.spawn];
    mapRef.current = s.map;
    setMapId(s.map);
    hero.current = { x: sp.x, y: sp.y, dir: sp.dir, frame: 0, anim: 0 };
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      /* private mode: progress just isn't kept */
    }
  }, [loaded, save]);

  /* --------------------------- achievements -------------------- */
  const got = useMemo(() => unlocked(save, { journalTotal: totalEntries, data }), [save, totalEntries, data]);
  const gotBefore = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!loaded) return;
    // the first look after loading is the baseline: only new ones are announced
    if (gotBefore.current) {
      for (const a of ACHIEVEMENTS) if (got.has(a.id) && !gotBefore.current.has(a.id)) setTimeout(() => toast(`★ Achievement · ${a.name}`), 700);
    }
    gotBefore.current = got;
  }, [got, loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  /* --------------------------- view size ----------------------- */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const scale = Math.max(2, Math.round(Math.min(w, h * 1.6) / 400));
      setView({ w: Math.ceil(w / scale), h: Math.ceil(h / scale), scale });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* --------------------------- toasts -------------------------- */
  const toast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  /* --------------------------- travel -------------------------- */
  const arrive = useCallback(
    (to: MapId, spawn: string) => {
      const map = MAPS[to];
      const sp = map.spawns[spawn] ?? Object.values(map.spawns)[0];
      mapRef.current = to;
      setMapId(to);
      reshuffle(); // a new place, a new set of sounds
      hero.current = { x: sp.x, y: sp.y, dir: sp.dir, frame: 0, anim: 0 };
      keys.current.clear();
      setTitleKey((k) => k + 1);
      const s = saveRef.current;
      const first = to !== "overworld" && !s.visited.includes(to);
      if (first) {
        const before = Math.max(1, ...s.visited.map((id) => data.towns[id as TownId]?.level ?? 1));
        const lv = data.towns[to as TownId]?.level ?? 1;
        if (lv > before) setTimeout(() => toast(`Level up! LV ${lv}`), 900);
      }
      setSave((p) => ({ ...p, map: to, spawn: map.spawns[spawn] ? spawn : Object.keys(map.spawns)[0], visited: first && !p.visited.includes(to) ? [...p.visited, to] : p.visited }));
    },
    [data, toast]
  );

  const travel = useCallback(
    (to: MapId, spawn: string) => {
      if (traveling.current) return;
      traveling.current = true;
      sfx("page");
      if (reducedRef.current) {
        arrive(to, spawn);
        traveling.current = false;
        return;
      }
      setFade(true);
      setTimeout(() => {
        arrive(to, spawn);
        setTimeout(() => {
          setFade(false);
          traveling.current = false;
        }, 60);
      }, FADE_MS);
    },
    [arrive]
  );

  /* --------------------------- realm --------------------------- */
  const setRealm = useCallback((realm: Realm) => {
    setSave((s) => ({
      ...s,
      realm,
      journal: realm === "ashen" && !s.journal.includes("eclipse") ? [...s.journal, "eclipse"] : s.journal,
    }));
    setTitleKey((k) => k + 1);
  }, []);

  const startEclipse = useCallback(
    (to: Realm) => {
      sfx("eclipse");
      if (reducedRef.current) {
        setRealm(to);
        return;
      }
      setEclipse(to);
      setTimeout(() => setRealm(to), 900);
      setTimeout(() => setEclipse(null), 1900);
    },
    [setRealm]
  );

  /* --------------------------- actions ------------------------- */
  const talk = useCallback(
    (id: string) => {
      keys.current.clear();
      sfx("talk");
      setConv(conversation(id, saveRef.current.realm, data, saveRef.current));
    },
    [data]
  );

  const run = useCallback(
    (actions: Action[]) => {
      for (const a of actions) {
        const s = saveRef.current;
        if (a.type === "journal" && cat.journal[a.id] && !s.journal.includes(a.id)) {
          setSave((p) => ({ ...p, journal: p.journal.includes(a.id) ? p.journal : [...p.journal, a.id] }));
          toast(`Journal · ${cat.journal[a.id].title}`);
        } else if (a.type === "item" && cat.items[a.id] && !s.items.includes(a.id)) {
          setSave((p) => ({ ...p, items: p.items.includes(a.id) ? p.items : [...p.items, a.id] }));
          toast(`Received · ${cat.items[a.id].name}`);
          sfx("item");
        } else if (a.type === "flag") {
          setSave((p) => ({ ...p, flags: { ...p.flags, [a.id]: true } }));
        } else if (a.type === "brawl") {
          setBrawl(true);
        } else if (a.type === "play") {
          keys.current.clear();
          setPlaying(a.game);
        } else if (a.type === "realm") {
          if (s.realm === "gilded") setWarning("switch");
          else startEclipse("gilded");
        } else if (a.type === "link") {
          if (/^https?:/.test(a.href)) window.open(a.href, "_blank", "noopener,noreferrer");
          else window.location.href = a.href;
        } else if (a.type === "talk") {
          // after the current box has closed
          setTimeout(() => talk(a.id), 0);
        } else if (a.type === "travel") {
          travel(a.to, a.spawn);
        }
      }
    },
    [cat, startEclipse, talk, toast, travel]
  );

  const talkSafa = useCallback(() => {
    keys.current.clear();
    sfx("talk");
    const lines = FAIRY_LINES[saveRef.current.realm];
    let i = Math.floor(Math.random() * lines.length);
    if (i === safaLine.current) i = (i + 1) % lines.length;
    safaLine.current = i;
    setConv({ speaker: "Safa", pages: [lines[i]] });
  }, []);

  const interact = useCallback(() => {
    const t = target.current;
    if (t?.interact) talk(t.interact);
  }, [talk]);

  const finishConv = useCallback(
    (choice: number | null) => {
      if (!conv) return;
      const actions = [...(conv.actions ?? []), ...(choice !== null && conv.choices ? conv.choices[choice].actions : [])];
      setConv(null);
      run(actions);
    },
    [conv, run]
  );

  /* --------------------------- auto-travel --------------------- */
  const stopTour = useCallback(() => {
    tourRef.current = null;
    setTouring(null);
  }, []);

  const tourStep = useCallback(
    (i: number) => {
      const tour = tourRef.current;
      if (!tour) return;
      if (i >= TOWN_ORDER.length) {
        stopTour();
        setSave((p) => ({ ...p, flags: { ...p.flags, toured: true } }));
        toast(saveRef.current.realm === "ashen" ? "The road is walked. Nothing more remains." : "The chronicle is told.");
        return;
      }
      tour.i = i;
      tour.waiting = false;
      setTouring(i);
      const town = TOWN_ORDER[i];
      travel(town, "gate");
      setTimeout(() => {
        if (tourRef.current !== tour) return;
        const ents = entsRef.current[town];
        const keeper = ents.find((e) => e.interact === `chapter:${town}`) ?? ents.find((e) => e.interact?.startsWith(`sign:${town}`));
        if (!keeper?.interact) {
          tourStep(i + 1);
          return;
        }
        const h = hero.current;
        const x1 = keeper.x;
        const y1 = keeper.y + 30;
        const dist = Math.hypot(x1 - h.x, y1 - h.y);
        tour.walk = { x0: h.x, y0: h.y, x1, y1, t0: performance.now(), dur: (dist / SPEED) * 1000, talk: keeper.interact };
      }, (reducedRef.current ? 0 : FADE_MS) + 450);
    },
    [stopTour, toast, travel]
  );
  const tourStepRef = useRef(tourStep);
  tourStepRef.current = tourStep;

  const startTour = useCallback(() => {
    keys.current.clear();
    tourRef.current = { i: 0, walk: null, waiting: false };
    tourStep(0);
  }, [tourStep]);

  // once the keeper has finished (and nothing else opened after), walk on to the next chapter
  useEffect(() => {
    const tour = tourRef.current;
    if (!tour || !tour.waiting || blocked) return;
    const id = setTimeout(() => {
      if (tourRef.current === tour && !blockedRef.current) tourStepRef.current(tour.i + 1);
    }, 700);
    return () => clearTimeout(id);
  }, [blocked, conv]);

  // on the tour, keepers only tell their story: no fights, trials, travel or eclipse offered mid-tour
  const tourTalk = useCallback(
    (id: string) => {
      keys.current.clear();
      sfx("talk");
      const c = conversation(id, saveRef.current.realm, data, saveRef.current);
      const calm = (acts: Action[]) => acts.every((a) => !["brawl", "play", "travel", "realm", "talk", "link"].includes(a.type));
      const choices = c.choices?.filter((ch) => calm(ch.actions));
      setConv({ ...c, actions: (c.actions ?? []).filter((a) => calm([a])), choices: choices && choices.length > 1 ? choices : undefined });
    },
    [data]
  );
  const talkRef = useRef(tourTalk);
  talkRef.current = tourTalk;

  /* --------------------------- input --------------------------- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (tourRef.current && !blockedRef.current) {
        if (e.key === "Escape") {
          e.preventDefault();
          tourRef.current = null;
          setTouring(null);
        }
        return;
      }
      if (blockedRef.current) return;
      const dir = KEY_DIR[e.key];
      if (dir) {
        e.preventDefault();
        keys.current.add(dir);
        hero.current.dir = dir;
        setHint(false);
        return;
      }
      if (e.repeat) return;
      if (e.key === "e" || e.key === "E" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        interact();
      } else if (e.key === "j" || e.key === "J") {
        e.preventDefault();
        keys.current.clear();
        setJournalOpen(true);
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        talk("map");
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        talkSafa();
      } else if (e.key === "Escape") {
        e.preventDefault();
        keys.current.clear();
        setMenuOpen(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      const dir = KEY_DIR[e.key];
      if (dir) keys.current.delete(dir);
    };
    const blur = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [interact, talk, talkSafa]);

  useEffect(() => {
    if (blocked) keys.current.clear();
  }, [blocked]);

  /* --------------------------- loop ---------------------------- */
  const travelRef = useRef(travel);
  travelRef.current = travel;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    const npcDirs: Record<string, Dir> = {};
    const taken = (e: Entity) => !!e.interact?.startsWith("relic:") && saveRef.current.items.includes(`relic-${e.interact.slice(6)}`);

    let fairy: FairyFollower | null = null;
    let fairyMap = "";

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const h = hero.current;
      const realm = saveRef.current.realm;
      const map = MAPS[mapRef.current];
      const ents = entsRef.current[map.id];

      // auto-travel: walk straight to the chapter's keeper, then let them speak
      const walk = tourRef.current?.walk;
      if (walk && !blockedRef.current) {
        const k = Math.min(1, (now - walk.t0) / Math.max(1, walk.dur));
        h.x = walk.x0 + (walk.x1 - walk.x0) * k;
        h.y = walk.y0 + (walk.y1 - walk.y0) * k;
        const ax = walk.x1 - walk.x0;
        const ay = walk.y1 - walk.y0;
        h.dir = Math.abs(ax) > Math.abs(ay) ? (ax < 0 ? "left" : "right") : ay < 0 ? "up" : "down";
        h.anim += dt;
        const was = h.frame;
        h.frame = Math.floor(h.anim * 8) % 4;
        if (h.frame !== was && h.frame % 2 === 1) sfx("step");
        if (k >= 1) {
          h.dir = "up";
          h.frame = 0;
          tourRef.current!.walk = null;
          tourRef.current!.waiting = true;
          talkRef.current(walk.talk);
        }
      }

      // movement
      let dx = 0;
      let dy = 0;
      if (!blockedRef.current && !tourRef.current) {
        const k = keys.current;
        if (k.has("left")) dx -= 1;
        if (k.has("right")) dx += 1;
        if (k.has("up")) dy -= 1;
        if (k.has("down")) dy += 1;
      }
      if (dx || dy) {
        const len = Math.hypot(dx, dy);
        const step = (SPEED * dt) / len;
        const nx = h.x + dx * step;
        const ny = h.y + dy * step;
        if (canStand(map, ents, nx, h.y, realm)) h.x = nx;
        if (canStand(map, ents, h.x, ny, realm)) h.y = ny;
        if (dx && !dy) h.dir = dx < 0 ? "left" : "right";
        else if (dy && !dx) h.dir = dy < 0 ? "up" : "down";
        else if (!keys.current.has(h.dir)) h.dir = dy < 0 ? "up" : "down";
        h.anim += dt;
        const was = h.frame;
        h.frame = Math.floor(h.anim * 8) % 4;
        if (h.frame !== was && h.frame % 2 === 1) sfx("step");
        const ex = exitAt(map, h.x, h.y);
        if (ex && !traveling.current) travelRef.current(ex.to, ex.spawn);
      } else {
        h.anim = 0;
        h.frame = 0;
      }

      target.current = blockedRef.current || tourRef.current ? null : findTarget(ents, h.x, h.y, h.dir, realm);

      for (const e of ents) {
        if (e.kind !== "npc") continue;
        npcDirs[e.id] = Math.hypot(h.x - e.x, h.y - e.y) < 56 ? faceToward(e, h.x, h.y) : "down";
      }

      let layers = statics.current.get(map);
      if (!layers) statics.current.set(map, (layers = {}));
      let stat = layers[realm];
      if (!stat) stat = layers[realm] = buildStatic(map, realm);
      const v = viewRef.current;
      if (coveredRef.current) {
        raf = requestAnimationFrame(loop);
        return;
      }
      const cam = drawFrame(
        ctx,
        stat,
        {
          map,
          entities: ents,
          realm,
          hood: saveRef.current.hood,
          hero: { x: h.x, y: h.y, dir: h.dir, frame: h.frame },
          npcDirs,
          taken,
          prompt: target.current,
          t: reducedRef.current ? 0 : now,
          reduced: reducedRef.current,
        },
        v.w,
        v.h
      );

      // Safa flies at his shoulder; drawn after the eclipse's darkening, so the dark never touches her
      const safa = safaRef.current;
      if (safa) {
        if (!fairy || fairyMap !== map.id) {
          fairy = new FairyFollower(h.x + 14, h.y - 28); // she arrives with him in a new place
          fairyMap = map.id;
        }
        fairy.update(dt, { x: h.x, y: h.y, dir: h.dir, moving: h.anim > 0 }, safa.trail, reducedRef.current);
        ctx.save();
        ctx.translate(-cam.camX, -cam.camY);
        drawParticles(ctx, safa, fairy.particles);
        drawFairy(ctx, safa, { x: fairy.x, y: fairy.y, left: fairy.left, t: reducedRef.current ? 0 : now, reduced: reducedRef.current, ashen: realm === "ashen" });
        ctx.restore();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* --------------------------- hint fade ----------------------- */
  useEffect(() => {
    const id = setTimeout(() => setHint(false), 12000);
    return () => clearTimeout(id);
  }, []);

  const realm = save.realm;
  const ui = UI[realm];
  const ashen = realm === "ashen";
  const map = MAPS[mapId];
  const placeName = mapId === "overworld" ? (ashen ? map.ashenName : map.name) : townName(data, mapId, realm);
  const prize = data.relics.find((r) => r.id === data.towns.arena.relics[0]);
  const gameFeats = readFeats(data);

  const menuItems: MenuItem[] = [
    { label: "Resume", run: () => setMenuOpen(false) },
    { label: "Auto-travel · watch the whole road", run: () => (setMenuOpen(false), startTour()) },
    { label: "Journal", run: () => (setMenuOpen(false), setJournalOpen(true)) },
    { label: "Map · fast travel", run: () => (setMenuOpen(false), talk("map")) },
    { label: `Achievements · ${got.size}/${ACHIEVEMENTS.length}`, run: () => (setMenuOpen(false), setAchOpen(true)) },
    {
      label: soundOn ? "Sound · on" : "Sound · off",
      run: () => {
        setMuted(soundOn);
        setSoundOn(!soundOn);
      },
    },
    { label: save.hood ? "Lower the hood" : "Raise the hood", run: () => setSave((s) => ({ ...s, hood: !s.hood })) },
    {
      label: ashen ? "Return to the light" : "Let the eclipse fall",
      run: () => {
        setMenuOpen(false);
        if (ashen) startEclipse("gilded");
        else setWarning("switch");
      },
    },
    { label: "Read the chronicle as a page", run: () => (window.location.href = "/classic") },
    {
      label: "Start over",
      run: () => {
        stopTour();
        setSave({ ...EMPTY_SAVE, hood: saveRef.current.hood });
        setMenuOpen(false);
        arrive("overworld", "start");
      },
    },
  ];

  const pressKey = (key: string) => window.dispatchEvent(new KeyboardEvent("keydown", { key }));
  const holdDir = (key: string, down: boolean) => {
    const dir = KEY_DIR[key];
    if (!dir) return;
    if (down && !blockedRef.current) {
      keys.current.add(dir);
      hero.current.dir = dir;
      setHint(false);
    } else keys.current.delete(dir);
  };

  return (
    <div ref={wrapRef} className="fixed inset-0 overflow-hidden" style={{ background: ashen ? "#050404" : "#1a1424", fontFamily: "var(--font-pixel)" }}>
      <h1 className="sr-only">The Chronicle of {data.name}</h1>
      <canvas
        ref={canvasRef}
        width={view.w}
        height={view.h}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ width: view.w * view.scale, height: view.h * view.scale, imageRendering: "pixelated" }}
        aria-label={`${placeName}. Use WASD or the arrow keys to move, E to talk, F to talk to Safa, M for the map.`}
      />

      {/* HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-2 md:p-3">
        <div className="whitespace-nowrap rounded-sm border-2 px-2.5 py-1.5 text-[11px] md:text-xs" style={{ background: `${ui.panel}e6`, borderColor: ui.border, color: ui.text, fontFamily: "var(--font-silkscreen)" }}>
          <div className="flex items-center gap-2">
            <span style={{ color: ui.accent }} title="Years into the career at the furthest chapter reached">
              LV {level}
            </span>
            <span>Spellblade Engineer</span>
          </div>
          <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-sm md:w-44" style={{ background: ashen ? "#2a2522" : "#e5dcc6" }} title="Chronicle discovered">
            <div
              className="h-full transition-[width] duration-700"
              style={{
                width: `${Math.round((found.length / totalEntries) * 100)}%`,
                background: ashen ? "linear-gradient(90deg,#5a0f0f,#c42020)" : "linear-gradient(90deg,#6d28d9,#be185d)",
              }}
            />
          </div>
          <div className="mt-1 text-[9px] opacity-70 md:text-[10px]">
            {placeName} · {found.length}/{totalEntries} discovered
            {save.items.length > 0 ? ` · ${save.items.length} item${save.items.length > 1 ? "s" : ""}` : ""}
          </div>
        </div>
        <div className="pointer-events-auto flex gap-1.5 text-[11px]" style={{ fontFamily: "var(--font-silkscreen)" }}>
          {!coarse && (
            <>
              <button className="whitespace-nowrap rounded-sm border-2 px-2 py-1" style={{ background: `${ui.panel}e6`, borderColor: ui.border, color: ui.text }} onClick={() => talk("map")}>
                M · Map
              </button>
              <button className="whitespace-nowrap rounded-sm border-2 px-2 py-1" style={{ background: `${ui.panel}e6`, borderColor: ui.border, color: ui.text }} onClick={() => setJournalOpen(true)}>
                J · Journal
              </button>
            </>
          )}
          <Link
            href="/classic"
            className="whitespace-nowrap rounded-sm border-2 px-2 py-1"
            style={{ background: `${ui.panel}e6`, borderColor: ui.border, color: ui.text }}
            title="The same portfolio as a plain website"
          >
            {coarse ? "Classic" : "Classic site ↗"}
          </Link>
          <button className="rounded-sm border-2 px-2 py-1" style={{ background: `${ui.panel}e6`, borderColor: ui.border, color: ui.text }} onClick={() => setMenuOpen(true)} aria-label="Menu">
            ☰
          </button>
        </div>
      </div>

      {/* chapter title card */}
      <div key={titleKey} className="chronicle-title pointer-events-none absolute inset-x-0 top-[18%] z-10 text-center" style={{ color: ashen ? "#e8dcc4" : "#fbf6ea", textShadow: ashen ? "0 0 14px #c42020, 0 2px 0 #000" : "0 2px 0 #2a1f3d, 0 0 18px #6d28d9" }}>
        <p className="text-[11px] uppercase tracking-[0.4em] md:text-sm" style={{ fontFamily: "var(--font-silkscreen)" }}>
          {map.chapter}
        </p>
        <p className="text-4xl md:text-6xl" style={{ fontFamily: ashen ? "var(--font-pirata)" : "var(--font-cinzel)" }}>
          {placeName}
        </p>
        <p className="mt-1 text-xs md:text-sm" style={{ fontFamily: "var(--font-silkscreen)" }}>
          {ashen ? "The Ashen Realm" : "The Gilded Realm"}
        </p>
      </div>

      {/* controls hint */}
      {hint && !blocked && !coarse && touring === null && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 text-center">
          <span className="rounded-sm border-2 px-3 py-1.5 text-[11px]" style={{ background: `${ui.panel}e6`, borderColor: ui.border, color: ui.text, fontFamily: "var(--font-silkscreen)" }}>
            WASD / arrows move · E talk · F Safa · J journal · M map · Esc menu
          </span>
        </div>
      )}

      {touring !== null && !blocked && (
        <div className="absolute inset-x-0 bottom-6 z-20 flex justify-center">
          <div className="flex items-center gap-3 rounded-sm border-2 px-3 py-1.5 text-[11px]" style={{ background: `${ui.panel}ee`, borderColor: ui.border, color: ui.text, fontFamily: "var(--font-silkscreen)" }}>
            <span>
              Auto-travel · chapter {touring + 1}/{TOWN_ORDER.length}
            </span>
            <button className="rounded-sm border px-2 py-0.5" style={{ borderColor: ui.accent, color: ui.accent }} onClick={stopTour}>
              Stop (Esc)
            </button>
          </div>
        </div>
      )}

      {/* toasts */}
      <div className="pointer-events-none absolute inset-x-0 top-24 z-30 flex flex-col items-center gap-1.5 md:top-28">
        {toasts.map((t) => (
          <div key={t.id} className="chronicle-toast rounded-sm border-2 px-3 py-1 text-xs md:text-sm" style={{ background: ui.panel, borderColor: ui.border, color: ui.accent }}>
            {t.text}
          </div>
        ))}
      </div>

      {conv && (
        <DialogueBox
          key={conv.speaker + conv.pages[0]}
          conv={conv}
          realm={realm}
          reduced={reduced}
          onDone={finishConv}
          portrait={conv.speaker === "Safa" && safaRef.current ? <SafaPortrait v={safaRef.current} realm={realm} reduced={reduced} /> : undefined}
          speakerColor={conv.speaker === "Safa" ? (ashen ? "#f9a8d4" : "#be185d") : undefined}
        />
      )}

      {journalOpen && (
        <Journal
          realm={realm}
          entries={found.map((id) => cat.journal[id])}
          items={save.items.map((id) => cat.items[id]).filter(Boolean)}
          total={totalEntries}
          onClose={() => setJournalOpen(false)}
        />
      )}

      {achOpen && <Achievements realm={realm} list={ACHIEVEMENTS} got={got} onClose={() => setAchOpen(false)} />}

      {menuOpen && <Menu realm={realm} items={menuItems} onClose={() => setMenuOpen(false)} />}

      {warning && (
        <EclipseWarning
          returning={warning === "returning"}
          onYes={() => {
            setWarning(false);
            startEclipse("ashen");
          }}
          onNo={() => setWarning(false)}
        />
      )}

      {brawl && (
        <Brawl
          realm={realm}
          hood={save.hood}
          reduced={reduced}
          prizeName={prize?.title}
          onExit={(result) => {
            setBrawl(false);
            if (result === "won") {
              toast(ashen ? "You alone still stand." : "Champion of the Arena!");
              const acts: Action[] = [{ type: "flag", id: "brawlWon" }];
              if (prize) acts.push({ type: "item", id: `relic-${prize.id}` }, { type: "journal", id: `relic-${prize.id}` });
              run(acts);
            }
          }}
        />
      )}

      {playing &&
        (() => {
          const Mini = MINIGAMES[playing];
          return (
            <Mini
              realm={realm}
              hood={save.hood}
              reduced={reduced}
              data={data}
              feats={gameFeats}
              onExit={(result) => {
                const id = playing;
                setPlaying(null);
                if (result === "won") {
                  const g = GAMES[id];
                  toast(g.boss ? `${g.title} defeated!` : `${g.title}: trial won!`);
                  run([
                    { type: "flag", id: `won-${id}` },
                    { type: "item", id: `trophy-${id}` },
                    { type: "journal", id: `deed-${id}` },
                  ]);
                }
              }}
            />
          );
        })()}

      {coarse && touring === null && !journalOpen && !menuOpen && !achOpen && !brawl && !playing && !warning && <TouchControls realm={realm} onDir={holdDir} onKey={pressKey} />}

      <div className="pointer-events-none absolute inset-0 z-40 bg-black transition-opacity" style={{ opacity: fade ? 1 : 0, transitionDuration: `${FADE_MS}ms` }} />

      {eclipse && <div className={`chronicle-eclipse pointer-events-none absolute inset-0 z-50 ${eclipse === "ashen" ? "to-ashen" : "to-gilded"}`} />}

      <Link href="/classic" className="sr-only focus:not-sr-only focus:absolute focus:bottom-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-white focus:px-3 focus:py-2 focus:text-black">
        Skip the game: read the chronicle as a page
      </Link>

      <style>{`
        .chronicle-title { animation: chronicle-title 3.2s ease forwards; opacity: 0; }
        @keyframes chronicle-title { 0% { opacity: 0; transform: translateY(8px); } 15%, 75% { opacity: 1; transform: none; } 100% { opacity: 0; } }
        .chronicle-toast { animation: chronicle-toast .3s ease; }
        @keyframes chronicle-toast { from { opacity: 0; transform: translateY(-6px); } }
        .chronicle-eclipse { animation: chronicle-eclipse 1.9s ease forwards; }
        .chronicle-eclipse.to-ashen { background: radial-gradient(circle at 50% 40%, #000 0 22%, #5a0f0f 40%, #0d0000 75%); }
        .chronicle-eclipse.to-gilded { background: radial-gradient(circle at 50% 40%, #fff8e1 0 20%, #a78bfa 45%, #2a1f3d 80%); }
        @keyframes chronicle-eclipse { 0% { opacity: 0; } 42%, 52% { opacity: 1; } 100% { opacity: 0; } }
        @media (prefers-reduced-motion: reduce) {
          .chronicle-title, .chronicle-toast, .chronicle-eclipse { animation-duration: .01s; }
          .chronicle-title { opacity: 1; animation: none; display: none; }
        }
      `}</style>
    </div>
  );
}
