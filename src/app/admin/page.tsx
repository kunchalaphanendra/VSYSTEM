import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import type {
  Candidate,
  Election,
  ElectionResults,
  EligibleVoter,
  Position,
} from "@/types/voting";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: elections } = await supabase
    .from("elections")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1);

  const election = (elections?.[0] as Election | undefined) ?? null;

  let positions: Position[] = [];
  let candidates: Candidate[] = [];
  let voters: EligibleVoter[] = [];
  let votedVoterIds: string[] = [];
  let results: ElectionResults | null = null;

  if (election) {
    const [
      { data: posData },
      { data: candData },
      { data: voterData },
      { data: partData },
      { data: resData },
    ] = await Promise.all([
      supabase
        .from("positions")
        .select("*")
        .eq("election_id", election.id)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("candidates")
        .select("*")
        .eq("election_id", election.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("eligible_voters")
        .select("*")
        .eq("election_id", election.id)
        .order("roll_number", { ascending: true }),
      supabase
        .from("voting_participation")
        .select("voter_id")
        .eq("election_id", election.id),
      supabase.rpc("get_election_results", { p_election_id: election.id }),
    ]);

    positions = (posData as Position[]) ?? [];
    candidates = (candData as Candidate[]) ?? [];
    voters = (voterData as EligibleVoter[]) ?? [];
    votedVoterIds = ((partData as { voter_id: string }[]) ?? []).map(
      (p) => p.voter_id
    );
    results = (resData as ElectionResults) ?? null;
  }

  return (
    <AdminDashboard
      adminEmail={user.email ?? "Administrator"}
      initialElection={election}
      initialPositions={positions}
      initialCandidates={candidates}
      initialVoters={voters}
      initialVotedVoterIds={votedVoterIds}
      initialResults={results}
    />
  );
}
