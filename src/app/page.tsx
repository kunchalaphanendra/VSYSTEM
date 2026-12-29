import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  Info,
  Users,
  Vote,
} from "lucide-react";
import { getLatestElectionBundle } from "@/lib/supabase/queries";
import { StatusBadge } from "@/components/StatusBadge";
import { CandidateCard } from "@/components/CandidateCard";
import { OpeningRibbon } from "@/components/OpeningRibbon";

export const revalidate = 10;

export default async function HomePage() {
  const { election, positions, candidates, schemaReady } =
    await getLatestElectionBundle();

  if (!schemaReady) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-amber-200 bg-amber-50/70 p-8 text-center shadow-sm">
        <Info className="mx-auto h-10 w-10 text-amber-600" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Database Setup Required
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Your Supabase connection is configured, but the voting tables have not
          been created yet. Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs text-amber-900">
            supabase/migrations/001_voting_schema.sql
          </code>{" "}
          in your Supabase SQL Editor, then refresh this page.
        </p>
      </div>
    );
  }

  if (!election) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Vote className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          No Election Configured Yet
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          The election portal is ready. An administrator can sign in to create an
          election, add positions and candidates, and upload eligible student
          roll numbers.
        </p>
        <div className="mt-6">
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Go to Admin Login
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const positionMap = new Map(positions.map((p) => [p.id, p.title]));
  const instructionLines = election.instructions
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-12">
      <OpeningRibbon
        electionTitle={election.title}
        welcomeMessage={election.welcome_message}
      />
      {/* Published Results Banner */}
      {election.results_published && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-6 py-4 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-semibold text-emerald-950">
                Official Election Results Published
              </p>
              <p className="text-xs text-emerald-800">
                Final vote counts and turnout statistics are now available.
              </p>
            </div>
          </div>
          <Link
            href="/election-info#results"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            View Results
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-12">
        <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-indigo-50/80 blur-3xl" />
        <div className="relative max-w-3xl">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={election.status} />
            <span className="text-xs font-medium text-slate-500">
              {positions.length} {positions.length === 1 ? "Position" : "Positions"} •{" "}
              {candidates.length}{" "}
              {candidates.length === 1 ? "Candidate" : "Candidates"}
            </span>
          </div>

          <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-indigo-600">
            {election.welcome_message}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            {election.title}
          </h1>

          {election.description && (
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              {election.description}
            </p>
          )}

          <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link
              href="/vote"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-7 py-3.5 text-base font-semibold text-white shadow-md shadow-indigo-600/20 transition-all hover:-translate-y-0.5 hover:bg-indigo-700 sm:w-auto"
            >
              <Vote className="h-5 w-5" />
              Cast Your Vote
            </Link>
            <Link
              href="/candidates"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
            >
              View All Candidates
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Voting Instructions + Available Positions */}
      <section className="grid gap-5 lg:grid-cols-2 lg:gap-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ClipboardList className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Voting Instructions
            </h2>
          </div>
          <ul className="mt-5 space-y-3">
            {instructionLines.map((line, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-sm leading-relaxed text-slate-600"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Available Positions
            </h2>
          </div>

          {positions.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">
              No election positions have been added yet.
            </p>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {positions.map((pos) => {
                const count = candidates.filter(
                  (c) => c.position_id === pos.id
                ).length;
                return (
                  <div
                    key={pos.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    <h3 className="font-semibold text-slate-900">{pos.title}</h3>
                    {pos.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {pos.description}
                      </p>
                    )}
                    <p className="mt-2 text-xs font-medium text-indigo-600">
                      {count} {count === 1 ? "Candidate" : "Candidates"}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Candidates Preview */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Meet the Candidates
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Review each candidate&apos;s profile before casting your ballot.
            </p>
          </div>
          {candidates.length > 0 && (
            <Link
              href="/candidates"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Browse by position
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {candidates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No candidates have been added yet.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {candidates.slice(0, 6).map((candidate) => (
              <CandidateCard
                key={candidate.id}
                candidate={candidate}
                positionTitle={positionMap.get(candidate.position_id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
