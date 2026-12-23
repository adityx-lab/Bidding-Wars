import type {
  AuthResponseDTO,
  CreateRoomPayload,
  RoomResultsDTO,
  RoomStateDTO,
  RoomSummaryDTO,
} from '@shared/types';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  const json = await res.json();
  if (!res.ok || !json.ok) {
    throw new Error(json?.error ?? `Request failed (${res.status})`);
  }
  return json as T;
}

export async function fetchPublicRooms(): Promise<RoomSummaryDTO[]> {
  const res = await request<{ ok: boolean; rooms: RoomSummaryDTO[] }>('/api/rooms');
  return res.rooms;
}

export async function createRoom(payload: CreateRoomPayload): Promise<AuthResponseDTO> {
  const res = await request<{ ok: boolean; data: AuthResponseDTO }>('/api/rooms', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function joinRoom(
  roomCode: string,
  ownerName: string,
  franchiseCode?: string,
  sessionToken?: string,
): Promise<AuthResponseDTO> {
  const res = await request<{ ok: boolean; data: AuthResponseDTO }>(
    `/api/rooms/${encodeURIComponent(roomCode.trim().toUpperCase())}/join`,
    {
      method: 'POST',
      body: JSON.stringify({ roomCode, ownerName, franchiseCode, sessionToken }),
    },
  );
  return res.data;
}

export async function fetchRoomState(roomCode: string): Promise<RoomStateDTO> {
  const res = await request<{ ok: boolean; data: RoomStateDTO }>(
    `/api/rooms/${encodeURIComponent(roomCode.trim().toUpperCase())}`,
  );
  return res.data;
}

export async function fetchRoomResults(roomCode: string): Promise<RoomResultsDTO> {
  const res = await request<{ ok: boolean; data: RoomResultsDTO }>(
    `/api/rooms/${encodeURIComponent(roomCode.trim().toUpperCase())}/results`,
  );
  return res.data;
}
