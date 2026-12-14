import type { GameData } from "../types";
import type { Entity, MapDef, MapId } from "../world";
import { ARENA } from "./arena";
import { OVERWORLD } from "./overworld";
import { ACADEMY, CAMP, CITADEL, GUILD, HOLLOW, STARLIT } from "./towns";

export const MAPS: Record<MapId, MapDef> = {
  overworld: OVERWORLD,
  starlit: STARLIT,
  hollow: HOLLOW,
  guild: GUILD,
  academy: ACADEMY,
  arena: ARENA,
  citadel: CITADEL,
  camp: CAMP,
};

/**
 * The entities that exist for this visitor's data: relic cases and lecterns
 * only appear when the CMS has something to put in them, and they get the
 * interaction that opens it.
 */
export function liveEntities(map: MapDef, data: GameData): Entity[] {
  const town = map.id === "overworld" ? null : data.towns[map.id];
  const out: Entity[] = [];
  for (const e of map.entities) {
    if (e.relic !== undefined) {
      const id = town?.relics[e.relic];
      if (!id) continue;
      out.push({ ...e, interact: `relic:${id}` });
    } else if (e.edu !== undefined) {
      if (!data.education[e.edu]) continue;
      out.push({ ...e, interact: `edu:${e.edu}` });
    } else out.push(e);
  }
  return out;
}
