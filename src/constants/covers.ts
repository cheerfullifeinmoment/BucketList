import aurora from "../assets/covers/aurora.svg";
import blossom from "../assets/covers/blossom.svg";
import cosmos from "../assets/covers/cosmos.svg";
import forest from "../assets/covers/forest.svg";
import lagoon from "../assets/covers/lagoon.svg";
import sunrise from "../assets/covers/sunrise.svg";
import type { TranslationKey } from "../i18n/translations";
import type { CoverId } from "../types";

export interface CoverOption {
  id: CoverId;
  src: string;
  labelKey: TranslationKey;
}

export const COVERS: CoverOption[] = [
  { id: "aurora", labelKey: "cover.aurora", src: aurora },
  { id: "sunrise", labelKey: "cover.sunrise", src: sunrise },
  { id: "lagoon", labelKey: "cover.lagoon", src: lagoon },
  { id: "forest", labelKey: "cover.forest", src: forest },
  { id: "blossom", labelKey: "cover.blossom", src: blossom },
  { id: "cosmos", labelKey: "cover.cosmos", src: cosmos },
];

export const DEFAULT_COVER_ID: CoverId = "aurora";

const COVER_IDS = new Set<string>(COVERS.map((cover) => cover.id));

export function isCoverId(value: unknown): value is CoverId {
  return typeof value === "string" && COVER_IDS.has(value);
}

export function getCover(id: CoverId): CoverOption {
  return COVERS.find((cover) => cover.id === id) ?? COVERS[0];
}
