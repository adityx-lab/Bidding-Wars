import { useEffect, useState } from 'react';
import {
  Award,
  Download,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  countryFlag,
  formatPrice,
  formatPriceCompact,
} from '@shared/constants';
import type { RoomResultsDTO, RoomStateDTO } from '@shared/types';
import { fetchRoomResults } from '../lib/api';
import { FranchiseCrest } from '../components/FranchiseCrest';
import { SquadInspector } from '../components/SquadInspector';

interface ResultsViewProps {
  room: RoomStateDTO;
  onPlayAgain: () => void;
}

export function ResultsView({ room, onPlayAgain }: ResultsViewProps) {
  const [results, setResults] = useState<RoomResultsDTO | null>(null);
  const [expandedFranchiseId, setExpandedFranchiseId] = useState<string | null>(null);

  useEffect(() => {
    void fetchRoomResults(room.code)
      .then((data) => {
        setResults(data);
        setExpandedFranchiseId(data.rankings[0]?.franchise.id ?? null);
      })
      .catch(() => {});
  }, [room.code]);

  const handleExportJson = () => {
    if (!results) return;
    const blob = new Blob([JSON.stringify(results, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bidding-wars-${room.code}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (!results) return;
    const rows = ['Rank,Franchise,Owner,Player,Role,Country,BoughtForLakhs,RTM'];
    for (const r of results.rankings) {
      for (const s of r.franchise.squad) {
        rows.push(
          `${r.rank},"${r.franchise.name}","${r.franchise.ownerName}","${s.player.name}",${s.player.role},"${s.player.country}",${s.boughtForLakhs},${s.soldViaRtm}`,
        );
      }
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bidding-wars-${room.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!results) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 text-center">
        <Trophy className="mx-auto h-10 w-10 text-gold-400 animate-pulse mb-3" />
        <p className="font-broadcast text-2xl font-bold uppercase tracking-wider text-slate-300">
          Calculating Final Squad Ratings...
        </p>
      </main>
    );
  }

  const champion = results.rankings[0];
  const maxSpend = Math.max(1, ...results.rankings.map((r) => r.purseSpentLakhs));

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      {/* Champion Hero Banner */}
      <section className="surface-hero rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <div className="relative">
            <FranchiseCrest code={champion.franchise.code} size="xl" />
            <div className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-gold-500 text-stadium-950 shadow-lg">
              <Trophy className="h-4 w-4 stroke-[2.5]" />
            </div>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-gold-400">
              Auction Champion · {results.roomName}
            </div>
            <h1 className="font-broadcast text-5xl sm:text-6xl font-extrabold uppercase tracking-wide text-white leading-none mt-1">
              {champion.franchise.name}
            </h1>
            <p className="mt-2 text-sm text-slate-300 tabular-nums">
              Power Score <strong className="text-gold-300">{champion.powerScore}</strong> · Best XI
              Rating <strong className="text-white">{champion.xiRating}</strong> ·{' '}
              {champion.franchise.squadCount} Players · Spent{' '}
              <strong className="text-white">{formatPrice(champion.purseSpentLakhs)}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/[0.12]"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            onClick={handleExportJson}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/[0.12]"
          >
            <Download className="h-3.5 w-3.5" /> JSON
          </button>
          <button
            onClick={onPlayAgain}
            className="btn-gold flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs uppercase tracking-wider"
          >
            <RotateCcw className="h-3.5 w-3.5" /> New Auction
          </button>
        </div>
      </section>

      {/* Awards Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <AwardCard
          icon={Flame}
          label="Most Expensive Buy"
          title={results.awards.mostExpensive?.player.name ?? '—'}
          subtitle={
            results.awards.mostExpensive
              ? `${results.awards.mostExpensive.franchiseCode} · ${formatPrice(results.awards.mostExpensive.amountLakhs)}`
              : 'No sales'
          }
          accent="text-gold-400"
        />
        <AwardCard
          icon={Sparkles}
          label="Biggest Steal"
          title={results.awards.biggestSteal?.player.name ?? '—'}
          subtitle={
            results.awards.biggestSteal
              ? `${results.awards.biggestSteal.franchiseCode} · ${formatPrice(results.awards.biggestSteal.amountLakhs)}`
              : 'No steals'
          }
          accent="text-turf-400"
        />
        <AwardCard
          icon={Zap}
          label="Longest Bidding War"
          title={results.awards.longestWar?.player.name ?? '—'}
          subtitle={
            results.awards.longestWar
              ? `${results.awards.longestWar.bidCount} bids · ${results.awards.longestWar.franchiseCode}`
              : '—'
          }
          accent="text-sky-400"
        />
        <AwardCard
          icon={Award}
          label="Total League Spend"
          title={formatPrice(results.totalSpentLakhs)}
          subtitle={`${results.totalSold} sold · ${results.totalUnsold} unsold`}
          accent="text-amber-300"
        />
      </section>

      {/* Leaderboard & Expandable Squads */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 surface-panel rounded-2xl p-5">
          <h2 className="font-broadcast text-2xl font-bold uppercase tracking-wider text-white mb-4">
            Final Franchise Standings
          </h2>

          <div className="space-y-2.5">
            {results.rankings.map((r) => {
              const selected = expandedFranchiseId === r.franchise.id;
              const spendPct = Math.round((r.purseSpentLakhs / maxSpend) * 100);
              return (
                <button
                  key={r.franchise.id}
                  onClick={() => setExpandedFranchiseId(r.franchise.id)}
                  className={`flex w-full flex-col gap-2 rounded-xl border p-3.5 text-left transition ${
                    selected
                      ? 'border-gold-400/60 bg-gold-500/10'
                      : 'border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 text-center font-broadcast text-2xl font-extrabold tabular-nums ${
                          r.rank === 1
                            ? 'text-gold-400'
                            : r.rank === 2
                              ? 'text-slate-200'
                              : r.rank === 3
                                ? 'text-amber-600'
                                : 'text-slate-500'
                        }`}
                      >
                        #{r.rank}
                      </span>
                      <FranchiseCrest code={r.franchise.code} size="md" />
                      <div className="min-w-0">
                        <div className="font-broadcast text-xl font-bold uppercase tracking-wide text-white truncate">
                          {r.franchise.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {r.franchise.ownerName} · {r.franchise.squadCount} players · XI{' '}
                          <strong className="text-slate-200">{r.xiRating}</strong>
                          {r.captain ? ` · C: ${r.captain.player.name}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-broadcast text-3xl font-extrabold text-gold-400 leading-none tabular-nums">
                        {r.powerScore}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400 tabular-nums mt-0.5">
                        {formatPriceCompact(r.purseSpentLakhs)} spent
                      </div>
                    </div>
                  </div>

                  {/* Spend comparison bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${spendPct}%`,
                        backgroundColor:
                          r.franchise.primaryColor === '#3A225D' || r.franchise.primaryColor === '#1B2133'
                            ? r.franchise.secondaryColor
                            : r.franchise.primaryColor,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Squad Breakdown */}
        <section className="lg:col-span-5 surface-panel rounded-2xl p-5">
          <h2 className="font-broadcast text-2xl font-bold uppercase tracking-wider text-white mb-4">
            Squad &amp; Best XI
          </h2>
          {(() => {
            const target =
              results.rankings.find((r) => r.franchise.id === expandedFranchiseId) ??
              results.rankings[0];
            return target ? (
              <SquadInspector franchise={target.franchise} settings={room.settings} />
            ) : null;
          })()}
        </section>
      </div>

      {/* Unsold pool chip summary */}
      {results.unsoldPlayers.length > 0 && (
        <section className="surface-panel rounded-2xl p-5">
          <h3 className="font-broadcast text-lg font-bold uppercase tracking-wider text-slate-300 mb-3">
            Unsold Players ({results.unsoldPlayers.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {results.unsoldPlayers.map((l) => (
              <span
                key={l.id}
                className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs text-slate-300"
              >
                {countryFlag(l.player.countryCode)} {l.player.name}{' '}
                <span className="text-slate-500">({l.player.role})</span>
              </span>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function AwardCard({
  icon: Icon,
  label,
  title,
  subtitle,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  title: string;
  subtitle: string;
  accent: string;
}) {
  return (
    <div className="surface-card rounded-xl p-4">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
        <Icon className={`h-3.5 w-3.5 ${accent}`} />
        <span>{label}</span>
      </div>
      <div className="font-broadcast text-2xl font-extrabold uppercase tracking-wide text-white mt-1.5 truncate">
        {title}
      </div>
      <div className="text-xs text-slate-400 tabular-nums mt-0.5 truncate">{subtitle}</div>
    </div>
  );
}
