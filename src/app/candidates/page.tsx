import Link from "next/link";
import { ArrowRight, Vote } from "lucide-react";
import { getLatestElectionBundle } from "@/lib/supabase/queries";
import { CandidatesBrowser } from "@/components/CandidatesBrowser";

export const revalidate = 10;

export default async function CandidatesPage() {
  const { election, positions, candidates } = await getLatestElectionBundle();

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Election Candidates
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {election
              ? `Candidates contesting in ${election.title}.`
              : "No active election has been configured yet."}
          </p>
        </div>

        {election?.status === "active" && (
          <Link
            href="/vote"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Vote className="h-4 w-4" />
            Proceed to Vote
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {election ? (
        <CandidatesBrowser positions={positions} candidates={candidates} />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Candidates will appear here once an election is created.
        </div>
      )}
    </div>
  );
}
