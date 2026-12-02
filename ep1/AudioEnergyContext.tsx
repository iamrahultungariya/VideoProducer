import React, { createContext, useContext } from 'react';

interface AudioEnergyState {
  globalEnergy: number | null;
  speakerEnergies: Record<string, number>;
}

const AudioEnergyContext = createContext<AudioEnergyState>({
  globalEnergy: null,
  speakerEnergies: {},
});

export const AudioEnergyProvider: React.FC<{
  energy: number | null;
  speakerEnergies?: Record<string, number>;
  children: React.ReactNode;
}> = ({ energy, speakerEnergies = {}, children }) => (
  <AudioEnergyContext.Provider value={{ globalEnergy: energy, speakerEnergies }}>
    {children}
  </AudioEnergyContext.Provider>
);

export function useAudioEnergy(speakerUid?: string): number | null {
  const ctx = useContext(AudioEnergyContext);
  if (speakerUid && speakerUid in ctx.speakerEnergies) {
    return ctx.speakerEnergies[speakerUid];
  }
  return ctx.globalEnergy;
}
