"use client";

import { useState } from "react";
import { Award, Eye, EyeOff, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Election, ElectionResults, Position } from "@/types/voting";

interface ResultsTabProps {
  election: Election | null;
  positions: Position[];
  results: ElectionResults | null;
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", text: string) => void;
}

export function ResultsTab({
  election,
  positions,
  results,
  onRefresh,
  onNotify,
}: ResultsTabProps) {
  const supabase = createClient();
  const [saving, setSaving] = useState(false);

  if (!election) {
    return (
      <p className="text-sm text-slate-500">
        Create an election first under Voting Controls.
      </p>
    );
  }

  async function handleTogglePublish() {
    if (!election) return;
    setSaving(true);
    try {
      const nextValue = !election.results_published;
      const { error } = await supabase
        .from("elections")
        .update({ results_published: nextValue })
        .eq("id", election.id);
      if (error) throw error;
      onNotify(
        "success",
        nextValue
          ? "Results are now published publicly."
          : "Results have been unpublished."
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to update publish status."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Election Results & Publication
            </h3>
            <p className="text-xs text-slate-500">
              Turnout: {results?.total_votes_submitted ?? 0} of{" "}
              {results?.total_eligible_voters ?? 0} eligible voters (
              {results?.turnout_percentage ?? 0}%)
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleTogglePublish}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition disabled:opacity-60 ${
            election.results_published
              ? "bg-slate-700 hover:bg-slate-800"
              : "bg-emerald-600 hover:bg-emerald-700"
          }`}
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : election.results_published ? (
            <EyeOff className="h-3.5 w-3.5" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
          {election.results_published ? "Unpublish Results" : "Publish Results"}
        </button>
      </div>

      {!results || positions.length === 0 ? (
        <p className="text-sm text-slate-500">No result data available yet.</p>
      ) : (
        <div className="space-y-6">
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
              <div
                key={pos.id}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h4 className="text-base font-bold text-slate-900">
                    {pos.title}
                  </h4>
                  <span className="text-xs font-medium text-slate-500">
                    {totalPosVotes} total votes
                  </span>
                </div>

                {posCandidates.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No candidates for this position.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {posCandidates.map((cand) => {
                      const pct =
                        totalPosVotes > 0
                          ? Math.round((cand.vote_count / totalPosVotes) * 1000) /
                            10
                          : 0;
                      const isWinner =
                        maxVotes > 0 && cand.vote_count === maxVotes;

                      return (
                        <div key={cand.candidate_id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900">
                                {cand.name}
                              </span>
                              <span className="font-mono text-xs text-slate-500">
                                ({cand.roll_number})
                              </span>
                              {isWinner && (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                  Leading
                                </span>
                              )}
                            </div>
                            <span className="font-bold text-slate-900">
                              {cand.vote_count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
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
      )}
    </div>
  );
}
