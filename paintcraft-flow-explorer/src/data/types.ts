export type StageKey = 'L' | 'S' | 'C' | 'E' | 'A' | 'P' | 'B' | 'M' | 'X' | 'Q' | 'H' | 'Z';
export type StatusKey = 'LIVE' | 'MANUAL' | 'P2' | 'GAP' | 'NR' | 'PROP';
export type Layer = 'SLA' | 'Ops' | 'Money' | 'Exc';

export interface Meta {
  title: string;
  subtitle: string;
  source: string;
  status: string;
  headline: string;
}

export interface Stage {
  k: StageKey;
  name: string;
  owner: string;
  done: string;
  codes: number;
}

export interface Step {
  id: string;
  sid: string | null;
  stage: StageKey;
  lane: string;
  p: string;
  t: string;
  s: StatusKey;
  g: string[];
  o: string[];
  col: number;
  page: number;
}

export interface StatusInfo {
  label: string;
  long: string;
  edge: string;
  tint: string;
}

export interface Gap {
  id: string;
  stage: StageKey;
  t: string;
  ref: string;
  theme: string;
}

export interface Theme {
  name: string;
  desc: string;
}

export interface Decision {
  id: string;
  t: string;
  now: string;
  who: string;
  lead: boolean;
}

export interface Comms {
  does: string;
  told: string;
  designed: string;
  field: string;
}

export interface RuleRow {
  layer: Layer;
  t: string;
}

export interface RuleGroup {
  name: string;
  col: string;
  rows: RuleRow[];
}

export interface Persona {
  id: string;
  desc: string;
}

export interface ValueLabel {
  v: string;
  l: string;
}

export interface Contractors {
  funnel: ValueLabel[];
  facts: string[];
  study: {
    rows: [string, string, string][];
    themes: [string, number][];
    notes: string[];
  };
  decided: string[];
  open: string[];
  blocker: string;
}

export interface Dispatcher {
  start: string;
  note: string;
  capacity: ValueLabel[];
  rules: string[];
  open: string[];
}

export interface PaintcraftData {
  stages: Stage[];
  gaps: Gap[];
  themes: Record<string, Theme>;
  themeOrder: string[];
  decisions: Decision[];
  comms: Record<StageKey, Comms>;
  rules: RuleGroup[];
  steps: Step[];
  wcodes: number;
  meta: Meta;
  status: Record<StatusKey, StatusInfo>;
  stageColors: Record<StageKey, string>;
  journeyOrder: StageKey[];
  personas: Persona[];
  kpis: ValueLabel[];
  startsNow: string[];
  contractors: Contractors;
  dispatcher: Dispatcher;
  deeperLinks: Record<string, string>;
  toConfirm: string[];
}
