export interface SavedSession {
  roomCode: string;
  franchiseId: string;
  franchiseCode: string;
  sessionToken: string;
  isHost: boolean;
  ownerName: string;
}

const SESSION_KEY = 'bidding_wars_session_v1';
const SOUND_KEY = 'bidding_wars_muted_v1';

export function saveSession(session: SavedSession) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSession;
    if (!parsed.roomCode || !parsed.sessionToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function saveMuted(muted: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) === '1';
  } catch {
    return false;
  }
}
