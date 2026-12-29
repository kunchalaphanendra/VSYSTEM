import Link from "next/link";
import {
  Award,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ShieldCheck,
  Vote,
} from "lucide-react";
import { getLatestElectionBundle } from "@/lib/supabase/queries";
import { StatusBadge } from "@/components/StatusBadge";

export const revalidate = 10;

function formatDate(iso: string | null) {
  if (!iso) return "Not specified";
  return new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function ElectionInfoPage() {
  const { election, positions, results } = await getLatestElectionBundle();

  if (!election) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        No election information is available yet.
      </div>
    );
  }

  const instructionLines = election.instructions
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <StatusBadge status={election.status} />
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {election.title}
            </h1>
            {election.description && (
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
                {election.description}
              </p>
            )}
          </div>
          {election.status === "active" && (
            <Link
              href="/vote"
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Vote className="h-4 w-4" />
              Vote Now
            </Link>
          )}
        </div>

        {/* Schedule Cards */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Calendar className="h-4 w-4 text-indigo-600" />
              Voting Opens
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {formatDate(election.starts_at)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Calendar className="h-4 w-4 text-indigo-600" />
              Voting Closes
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {formatDate(election.ends_at)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Integrity Guarantee
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              1 Vote Per Roll Number
            </p>
          </div>
        </div>
      </div>

      {/* Instructions & Positions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-sm">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="h-5 w-5 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Step-by-Step Voting Guide
            </h2>
          </div>
          <ul className="mt-4 space-y-3">
            {instructionLines.map((line, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Contested Positions ({positions.length})
          </h2>
          {positions.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No positions configured yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {positions.map((pos, index) => (
                <div
                  key={pos.id}
                  className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {pos.title}
                    </h3>
                    {pos.description && (
                      <p className="mt-0.5 text-xs text-slate-600">
                        {pos.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Published Results Section */}
      {election.results_published && results && (
        <section
          id="results"
          className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Official Election Results
                </h2>
                <p className="text-sm text-slate-600">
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
                  <h3 className="text-lg font-bold text-slate-900">
                    {pos.title}
                  </h3>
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
                            <div className="flex items-center gap-2">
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
                              {cand.vote_count} votes ({pct}%)
                            </span>
                          </div>
                          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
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
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
