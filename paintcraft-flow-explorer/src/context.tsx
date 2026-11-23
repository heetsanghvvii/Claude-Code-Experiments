import { createContext, useContext } from 'react';

export interface AppCtx {
  issues: boolean;
  setIssues: (v: boolean) => void;
  openStep: (id: string) => void;
  openDeeper: (sid: string) => void;
  presenting: boolean;
}

export const Ctx = createContext<AppCtx>({
  issues: false,
  setIssues: () => {},
  openStep: () => {},
  openDeeper: () => {},
  presenting: false,
});

export const useApp = () => useContext(Ctx);
