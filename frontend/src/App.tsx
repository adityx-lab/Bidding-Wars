import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AuthResponseDTO,
  BotPersonality,
  ChatMessageDTO,
  RoomStateDTO,
  SocketAck,
} from '@shared/types';
import { getSocket } from './lib/socket';
import { joinRoom } from './lib/api';
import {
  clearSession,
  loadMuted,
  loadSession,
  saveMuted,
  saveSession,
  type SavedSession,
} from './lib/storage';
import {
  playBidSound,
  playGavelSold,
  playRtmAlert,
  playTickSound,
  playUnsoldSound,
  setSoundMuted,
} from './lib/sound';
import { TopBar } from './components/TopBar';
import { HomeView } from './views/HomeView';
import { LobbyView } from './views/LobbyView';
import { AuctionView } from './views/AuctionView';
import { ResultsView } from './views/ResultsView';

export default function App() {
  const [session, setSession] = useState<SavedSession | null>(null);
  const [room, setRoom] = useState<RoomStateDTO | null>(null);
  const [connected, setConnected] = useState(false);
  const [muted, setMuted] = useState(() => loadMuted());
  const [toast, setToast] = useState<string | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [restoring, setRestoring] = useState(true);

  const prevBidCountRef = useRef(0);
  const prevOutcomeTsRef = useRef(0);
  const prevStatusRef = useRef<string | null>(null);
  const lastTickSecRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  useEffect(() => {
    setSoundMuted(muted);
    saveMuted(muted);
  }, [muted]);

  // Play crisp Web Audio cues on state transitions
  useEffect(() => {
    if (!room) return;
    const currentBidsLen = room.currentBids.length;
    if (currentBidsLen > prevBidCountRef.current && prevBidCountRef.current >= 0 && room.status === 'LIVE') {
      const latest = room.currentBids[currentBidsLen - 1];
      if (latest) {
        playBidSound(latest.type === 'JUMP');
      }
    }
    prevBidCountRef.current = currentBidsLen;

    if (room.lastOutcome && room.lastOutcome.timestamp !== prevOutcomeTsRef.current) {
      prevOutcomeTsRef.current = room.lastOutcome.timestamp;
      if (room.lastOutcome.status === 'SOLD') playGavelSold();
      else playUnsoldSound();
    }

    if (room.status === 'RTM' && prevStatusRef.current !== 'RTM') {
      playRtmAlert();
    }
    prevStatusRef.current = room.status;
  }, [room]);

  // Subtle tick sound in last 4 seconds
  useEffect(() => {
    if (!room || room.status !== 'LIVE' || !room.timerEndsAt) {
      lastTickSecRef.current = null;
      return;
    }
    const id = window.setInterval(() => {
      const sec = Math.ceil((room.timerEndsAt! - (Date.now() + clockOffsetMs)) / 1000);
      if (sec <= 4 && sec >= 1 && sec !== lastTickSecRef.current) {
        lastTickSecRef.current = sec;
        playTickSound(sec <= 2);
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [room?.status, room?.timerEndsAt, clockOffsetMs]);

  // Socket.io lifecycle
  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setConnected(true);
      const saved = loadSession();
      if (saved) {
        socket.emit(
          'room:subscribe',
          { roomCode: saved.roomCode, sessionToken: saved.sessionToken },
          (res: SocketAck<RoomStateDTO>) => {
            if (res?.ok && res.data) {
              setClockOffsetMs(res.data.serverTime - Date.now());
              setRoom(res.data);
            }
          },
        );
      }
    };

    const onDisconnect = () => setConnected(false);

    const onRoomState = (nextState: RoomStateDTO) => {
      setClockOffsetMs(nextState.serverTime - Date.now());
      setRoom(nextState);
    };

    const onChatNew = (msg: ChatMessageDTO) => {
      setRoom((prev) => {
        if (!prev) return prev;
        if (prev.chat.some((m) => m.id === msg.id)) return prev;
        return { ...prev, chat: [...prev.chat.slice(-79), msg] };
      });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:state', onRoomState);
    socket.on('chat:new', onChatNew);
    setConnected(socket.connected);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:state', onRoomState);
      socket.off('chat:new', onChatNew);
    };
  }, []);

  // Attempt seamless reconnect on page load
  useEffect(() => {
    const saved = loadSession();
    if (!saved) {
      setRestoring(false);
      return;
    }

    joinRoom(saved.roomCode, saved.ownerName, saved.franchiseCode, saved.sessionToken)
      .then((auth) => {
        setSession(saved);
        setClockOffsetMs(auth.room.serverTime - Date.now());
        setRoom(auth.room);
        getSocket().emit('room:subscribe', {
          roomCode: saved.roomCode,
          sessionToken: saved.sessionToken,
        });
      })
      .catch(() => {
        clearSession();
      })
      .finally(() => {
        setRestoring(false);
      });
  }, []);

  const handleAuthenticated = (auth: AuthResponseDTO, ownerName: string) => {
    const saved: SavedSession = {
      roomCode: auth.room.code,
      franchiseId: auth.franchiseId,
      franchiseCode: auth.franchiseCode,
      sessionToken: auth.sessionToken,
      isHost: auth.isHost,
      ownerName,
    };
    saveSession(saved);
    setSession(saved);
    setClockOffsetMs(auth.room.serverTime - Date.now());
    setRoom(auth.room);

    getSocket().emit('room:subscribe', {
      roomCode: saved.roomCode,
      sessionToken: saved.sessionToken,
    });
  };

  const handleLeave = () => {
    clearSession();
    setSession(null);
    setRoom(null);
    prevBidCountRef.current = 0;
    prevOutcomeTsRef.current = 0;
  };

  const emitAction = useCallback(
    (event: string, payload?: unknown) => {
      const socket = getSocket();
      const cb = (res: SocketAck) => {
        if (res && !res.ok && res.error) {
          showToast(res.error);
        }
      };
      if (payload !== undefined) {
        socket.emit(event, payload, cb);
      } else {
        socket.emit(event, cb);
      }
    },
    [showToast],
  );

  const myFranchise =
    room && session ? room.franchises.find((f) => f.id === session.franchiseId) ?? null : null;
  const isHost = Boolean(session?.isHost || myFranchise?.isHost);

  return (
    <div className="min-h-screen bg-stadium-950 text-slate-100">
      <TopBar
        room={room}
        myFranchiseCode={session?.franchiseCode ?? null}
        connected={connected}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        onLeave={room ? handleLeave : undefined}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-red-500/40 bg-stadium-900/95 px-4 py-2.5 text-xs font-bold text-red-300 shadow-2xl animate-fade-up">
          {toast}
        </div>
      )}

      {restoring ? (
        <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center text-sm text-slate-400">
          Connecting to Bidding Wars Arena...
        </div>
      ) : !room || !session ? (
        <HomeView onAuthenticated={handleAuthenticated} />
      ) : room.status === 'LOBBY' ? (
        <LobbyView
          room={room}
          myFranchise={myFranchise}
          isHost={isHost}
          onAddBot={(personality: BotPersonality) =>
            emitAction('lobby:add_bot', { personality })
          }
          onRemoveFranchise={(franchiseId) =>
            emitAction('lobby:remove_franchise', { franchiseId })
          }
          onToggleReady={(ready) => emitAction('lobby:ready', { ready })}
          onStartAuction={() => emitAction('auction:start')}
        />
      ) : room.status === 'COMPLETED' ? (
        <ResultsView room={room} onPlayAgain={handleLeave} />
      ) : (
        <AuctionView
          room={room}
          myFranchise={myFranchise}
          isHost={isHost}
          clockOffsetMs={clockOffsetMs}
          onBid={(jump = false) =>
            emitAction('bid:place', {
              amountLakhs: jump ? room.jumpBidLakhs : undefined,
              jump,
            })
          }
          onPass={() => emitAction('bid:pass')}
          onRtmAction={(action, counterAmountLakhs) =>
            emitAction('rtm:action', { action, counterAmountLakhs })
          }
          onPauseToggle={() =>
            emitAction(room.status === 'PAUSED' ? 'auction:resume' : 'auction:pause')
          }
          onForceHammer={() => emitAction('auction:force_hammer')}
          onStartAccelerated={() => emitAction('auction:start_accelerated')}
          onCompleteAuction={() => emitAction('auction:complete')}
          onSendChat={(message) => emitAction('chat:send', { message })}
        />
      )}
    </div>
  );
}
