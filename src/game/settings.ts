export interface Settings {
  readonly roadSpeed_pxps: number;
  readonly sectionLength_s: number;
  readonly hordeDensity_x: number;
  readonly threatAdapts_pct: number;
  readonly gateRaise: boolean;
  readonly bigSquadSlower: boolean;
  readonly grenadeCooldown_s: number;
  readonly frameCap_fps: number;
  readonly batterySaver_fps: number;
}

// The run length, boss sections and squad sizes belong to the model: see
// src/core/run.ts.
export const settings: Settings = {
  roadSpeed_pxps: 75,
  sectionLength_s: 50,
  hordeDensity_x: 1.2,
  threatAdapts_pct: 50,
  gateRaise: true,
  bigSquadSlower: true,
  grenadeCooldown_s: 8,
  frameCap_fps: 60,
  batterySaver_fps: 30,
};
