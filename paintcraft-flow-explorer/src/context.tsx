import { createContext, useContext } from 'react';

export interface AppCtx {
  openStep: (id: string) => void;
  openDeeper: (sid: string) => void;
  presenting: boolean;
}

export const Ctx = createContext<AppCtx>({
  openStep: () => {},
  openDeeper: () => {},
  presenting: false,
});

export const useApp = () => useContext(Ctx);
