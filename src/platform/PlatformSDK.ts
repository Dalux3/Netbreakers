/** Plattform-Schnittstelle. Bis Phase 12 ein No-op (kein SDK, keine Werbung). */
export const PlatformSDK = {
  async init(): Promise<void> {},
  loadingFinished(): void {},
  gameplayStart(): void {},
  gameplayStop(): void {},
  happytime(): void {},
};
