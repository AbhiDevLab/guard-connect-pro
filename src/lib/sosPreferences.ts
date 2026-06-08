const CALL_911_KEY = 'sos_call_911_enabled';

export function getCall911Enabled(): boolean {
  if (typeof window === 'undefined') return true;
  const v = window.localStorage.getItem(CALL_911_KEY);
  if (v === null) return true; // default ON
  return v === 'true';
}

export function setCall911Enabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CALL_911_KEY, String(enabled));
}
