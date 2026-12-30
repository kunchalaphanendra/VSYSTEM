import { Award } from "lucide-react";
import type { ElectionResults, Position } from "@/types/voting";

interface PublishedResultsSectionProps {
  positions: Position[];
  results: ElectionResults;
}

export function PublishedResultsSection({
  positions,
  results,
}: PublishedResultsSectionProps) {
  return (
    <section
      id="results"
      className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Official Election Results
            </h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              Turnout: {results.total_votes_submitted} of{" "}
              {results.total_eligible_voters} eligible voters (
              {results.turnout_percentage}%)
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-8">
        {positions.map((pos) => {
          const posCandidates = results.candidates.filter(
            (c) => c.position_id === pos.id
          );
          const totalPosVotes = posCandidates.reduce(
            (sum, c) => sum + c.vote_count,
            0
          );
          const maxVotes = Math.max(
            0,
            ...posCandidates.map((c) => c.vote_count)
          );

          return (
            <div key={pos.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                  {pos.title}
                </h3>
                <span className="text-xs font-medium text-slate-500">
                  {totalPosVotes} total votes
                </span>
              </div>

              {posCandidates.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No candidates for this position.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {posCandidates.map((cand) => {
                    const pct =
                      totalPosVotes > 0
                        ? Math.round((cand.vote_count / totalPosVotes) * 1000) /
                          10
                        : 0;
                    const isWinner =
                      maxVotes > 0 && cand.vote_count === maxVotes;

                    return (
                      <div
                        key={cand.candidate_id}
                        className={`rounded-2xl border p-4 ${
                          isWinner
                            ? "border-emerald-300 bg-emerald-50/50"
                            : "border-slate-100 bg-slate-50/60"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              {cand.name}
                            </span>
                            <span className="rounded bg-white px-2 py-0.5 font-mono text-xs text-slate-500">
                              {cand.roll_number}
                            </span>
                            {isWinner && (
                              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                Leading
                              </span>
                            )}
                          </div>
                          <span className="text-sm font-bold text-slate-900">
                            {cand.vote_count} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isWinner ? "bg-emerald-500" : "bg-indigo-500"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
