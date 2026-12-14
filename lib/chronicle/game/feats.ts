/**
 * The real numbers behind the mini-games and bosses, read out of the CMS text
 * (chapter achievements, project metrics and descriptions). If a number isn't
 * there, the game simply doesn't show one: nothing here is ever invented.
 */

import type { GameData } from "./types";

export interface Feats {
  /** Deploy Beast: manual deploy minutes → automated minutes */
  deploy?: { from: number; to: number; line: string };
  /** Sluggard Wraith: page load seconds before → after */
  load?: { from: number; to: number; line: string };
  /** Scrying Eye */
  scan?: { scanners?: string; perMinute?: string; seconds?: number; line: string };
  /** Sage's Riddles */
  students?: { count: string; line: string };
  /** Tavern Rush */
  oracle?: { accuracy?: string; line?: string };
}

const num = (s: string) => Number(s.replace(/,/g, ""));

export function feats(d: GameData): Feats {
  const texts: string[] = [];
  for (const t of Object.values(d.towns)) if (t.chapter) texts.push(...t.chapter.achievements, t.chapter.description);
  for (const r of d.relics) texts.push(...r.metrics, r.description);
  texts.push(...d.stats.map((s) => `${s.value} ${s.label} ${s.description ?? ""}`));
  const lines = texts.filter(Boolean);
  const first = (re: RegExp) => {
    for (const l of lines) {
      const m = l.match(re);
      if (m) return { m, line: l };
    }
    return null;
  };

  const out: Feats = {};

  const dep = first(/~?(\d+)[-\s]*min(?:ute)?s?\s+manual[^.]*?~?(\d+)[-\s]*min/i);
  if (dep && num(dep.m[1]) > num(dep.m[2])) out.deploy = { from: num(dep.m[1]), to: num(dep.m[2]), line: dep.line };

  const load = first(/page load[^.]*?from\s+~?([\d.]+)\s*s\b[^.]*?to\s+~?([\d.]+)\s*s\b/i);
  if (load && num(load.m[1]) > num(load.m[2])) out.load = { from: num(load.m[1]), to: num(load.m[2]), line: load.line };

  const sc = first(/~?([\d,]+)\s+(?:physical\s+)?(?:document\s+)?scanners/i);
  if (sc) {
    const pm = sc.line.match(/~?([\d,]+)\s+checks per minute/i) ?? first(/~?([\d,]+)\s+checks per minute/i)?.m;
    const sec = sc.line.match(/~?(\d+)\s+seconds/i) ?? first(/check[^.]*?~?(\d+)\s+seconds/i)?.m;
    out.scan = { scanners: `~${sc.m[1]}`, perMinute: pm ? `~${pm[1]}` : undefined, seconds: sec ? num(sec[1]) : undefined, line: sc.line };
  }

  const st = first(/(\d[\d,]*\+?)\s+students/i);
  if (st) out.students = { count: st.m[1], line: st.line };

  const acc = first(/(\d+%\+?)\s+(?:recommendation\s+)?accuracy/i);
  const rec = first(/recommendation/i);
  if (acc || rec) out.oracle = { accuracy: acc?.m[1], line: rec?.line ?? acc?.line };

  return out;
}
