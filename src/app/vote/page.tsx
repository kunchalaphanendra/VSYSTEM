import Link from "next/link";
import { getLatestElectionBundle } from "@/lib/supabase/queries";
import { VotingFlow } from "@/components/VotingFlow";

export const revalidate = 10;

export default async function VotePage() {
  const { election, positions, candidates, schemaReady } =
    await getLatestElectionBundle();

  if (!schemaReady || !election) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">
          Voting Unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          No election is currently configured in the database.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <VotingFlow
      election={election}
      positions={positions}
      candidates={candidates}
    />
  );
}
