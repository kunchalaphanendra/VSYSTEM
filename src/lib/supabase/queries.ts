import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Candidate, Election, ElectionResults, Position } from "@/types/voting";

export interface ElectionBundle {
  election: Election | null;
  positions: Position[];
  candidates: Candidate[];
  results: ElectionResults | null;
  schemaReady: boolean;
}

export async function getLatestElectionBundle(): Promise<ElectionBundle> {
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data: elections, error: electionError } = await supabase
    .from("elections")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1);

  if (electionError) {
    return {
      election: null,
      positions: [],
      candidates: [],
      results: null,
      schemaReady: false,
    };
  }

  const election = (elections?.[0] as Election | undefined) ?? null;
  if (!election) {
    return {
      election: null,
      positions: [],
      candidates: [],
      results: null,
      schemaReady: true,
    };
  }

  const [{ data: positions }, { data: candidates }] = await Promise.all([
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
  ]);

  let results: ElectionResults | null = null;
  if (election.results_published) {
    const { data: rpcResults } = await supabase.rpc("get_election_results", {
      p_election_id: election.id,
    });
    if (rpcResults) {
      results = rpcResults as ElectionResults;
    }
  }

  return {
    election,
    positions: (positions as Position[]) ?? [],
    candidates: (candidates as Candidate[]) ?? [],
    results,
    schemaReady: true,
  };
}
