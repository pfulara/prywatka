import type { PlayerState, ScreenState } from "@imprezownia/shared";

export interface ScreenGameProps<V = NonNullable<ScreenState["view"]>> {
  view: V;
  state: ScreenState;
  left: number;
  /** Głośność ekranu, 0–1. */
  volume: number;
}
export interface PhoneGameProps<V = NonNullable<PlayerState["view"]>> {
  view: V;
  state: PlayerState;
  left: number;
  act: (action: unknown) => Promise<string | null>;
}
