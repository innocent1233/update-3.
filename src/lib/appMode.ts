const KEY = "studylab_app_mode";
export type AppMode = "solo" | "saas";

export function getAppMode(): AppMode | null {
  const v = localStorage.getItem(KEY);
  return v === "solo" || v === "saas" ? v : null;
}

export function setAppMode(mode: AppMode): void {
  localStorage.setItem(KEY, mode);
}

export function clearAppMode(): void {
  localStorage.removeItem(KEY);
}
