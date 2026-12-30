import aurora from "../assets/covers/aurora.svg";
import alpine from "../assets/covers/alpine.svg";
import blossom from "../assets/covers/blossom.svg";
import city from "../assets/covers/city.svg";
import cosmos from "../assets/covers/cosmos.svg";
import desert from "../assets/covers/desert.svg";
import forest from "../assets/covers/forest.svg";
import lagoon from "../assets/covers/lagoon.svg";
import library from "../assets/covers/library.svg";
import lighthouse from "../assets/covers/lighthouse.svg";
import meadow from "../assets/covers/meadow.svg";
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
  { id: "desert", labelKey: "cover.desert", src: desert },
  { id: "alpine", labelKey: "cover.alpine", src: alpine },
  { id: "city", labelKey: "cover.city", src: city },
  { id: "meadow", labelKey: "cover.meadow", src: meadow },
  { id: "lighthouse", labelKey: "cover.lighthouse", src: lighthouse },
  { id: "library", labelKey: "cover.library", src: library },
];

export const DEFAULT_COVER_ID: CoverId = "aurora";

const COVER_IDS = new Set<string>(COVERS.map((cover) => cover.id));

export function isCoverId(value: unknown): value is CoverId {
  return typeof value === "string" && COVER_IDS.has(value);
}

export function getCover(id: CoverId): CoverOption {
  return COVERS.find((cover) => cover.id === id) ?? COVERS[0];
}
