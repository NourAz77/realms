"use client";

/**
 * The trials and bosses, each loaded only when it's opened: most visitors
 * never play them, so they don't weigh on the first load of the world.
 */

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { GameId } from "@/lib/chronicle/game/types";
import type { MiniProps } from "./kit";

export type { GameResult, MiniProps } from "./kit";

const loading = () => <div className="fixed inset-0 z-40 bg-black/60" aria-busy="true" />;

export const MINIGAMES: Record<GameId, ComponentType<MiniProps>> = {
  scry: dynamic(() => import("./scrying-eye").then((m) => m.ScryingEye), { ssr: false, loading }),
  tavern: dynamic(() => import("./tavern-rush").then((m) => m.TavernRush), { ssr: false, loading }),
  riddles: dynamic(() => import("./sages-riddles").then((m) => m.SagesRiddles), { ssr: false, loading }),
  deploy: dynamic(() => import("./deploy-beast").then((m) => m.DeployBeast), { ssr: false, loading }),
  wraith: dynamic(() => import("./sluggard-wraith").then((m) => m.SluggardWraith), { ssr: false, loading }),
};
