import { useState } from 'react';
import type { AuctionLotDTO, FranchiseDTO, PlayerDTO, RoomStateDTO } from '@shared/types';
import { FranchiseRail } from '../components/FranchiseRail';
import { AuctionStage } from '../components/AuctionStage';
import { UtilityPanel, type UtilityTab } from '../components/UtilityPanel';
import { PlayerCardModal } from '../components/PlayerCardModal';

interface AuctionViewProps {
  room: RoomStateDTO;
  myFranchise: FranchiseDTO | null;
  isHost: boolean;
  clockOffsetMs: number;
  onBid: (jump?: boolean) => void;
  onPass: () => void;
  onRtmAction: (action: 'INVOKE' | 'PASS' | 'COUNTER' | 'MATCH' | 'FOLD', counterAmountLakhs?: number) => void;
  onPauseToggle: () => void;
  onForceHammer: () => void;
  onStartAccelerated: () => void;
  onCompleteAuction: () => void;
  onSendChat: (msg: string) => void;
}

export function AuctionView({
  room,
  myFranchise,
  isHost,
  clockOffsetMs,
  onBid,
  onPass,
  onRtmAction,
  onPauseToggle,
  onForceHammer,
  onStartAccelerated,
  onCompleteAuction,
  onSendChat,
}: AuctionViewProps) {
  const [activeTab, setActiveTab] = useState<UtilityTab>('HISTORY');
  const [selectedFranchiseId, setSelectedFranchiseId] = useState(
    myFranchise?.id ?? room.franchises[0]?.id ?? '',
  );
  const [inspected, setInspected] = useState<{
    player: PlayerDTO;
    lot?: AuctionLotDTO | null;
  } | null>(null);

  const handleSelectFranchise = (id: string) => {
    setSelectedFranchiseId(id);
    setActiveTab('SQUAD');
  };

  return (
    <main className="mx-auto max-w-[1600px] px-3 sm:px-5 py-3">
      <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_310px] gap-3 items-start">
        <div className="order-2 lg:order-1">
          <FranchiseRail
            franchises={room.franchises}
            settings={room.settings}
            myFranchiseId={myFranchise?.id ?? null}
            highestBidderId={room.highestBidderId}
            passedFranchiseIds={room.passedFranchiseIds}
            selectedFranchiseId={selectedFranchiseId}
            onSelectFranchise={handleSelectFranchise}
          />
        </div>

        <div className="order-1 lg:order-2">
          <AuctionStage
            room={room}
            myFranchise={myFranchise}
            isHost={isHost}
            clockOffsetMs={clockOffsetMs}
            onBid={onBid}
            onPass={onPass}
            onRtmAction={onRtmAction}
            onPauseToggle={onPauseToggle}
            onForceHammer={onForceHammer}
            onStartAccelerated={onStartAccelerated}
            onCompleteAuction={onCompleteAuction}
          />
        </div>

        <div className="order-3">
          <UtilityPanel
            room={room}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            selectedFranchiseId={selectedFranchiseId}
            onSelectFranchise={setSelectedFranchiseId}
            onSendChat={onSendChat}
            onInspectPlayer={(player, lot) => setInspected({ player, lot })}
          />
        </div>
      </div>

      {inspected && (
        <PlayerCardModal
          player={inspected.player}
          lot={inspected.lot}
          onClose={() => setInspected(null)}
        />
      )}
    </main>
  );
}
