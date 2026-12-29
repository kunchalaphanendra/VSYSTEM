"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ListChecks,
  LogOut,
  Settings,
  UserCheck,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  Candidate,
  Election,
  ElectionResults,
  EligibleVoter,
  Position,
} from "@/types/voting";
import { StatusBadge } from "@/components/StatusBadge";
import { ElectionControlsTab } from "@/components/admin/ElectionControlsTab";
import { PositionsTab } from "@/components/admin/PositionsTab";
import { CandidatesTab } from "@/components/admin/CandidatesTab";
import { VotersTab } from "@/components/admin/VotersTab";
import { ResultsTab } from "@/components/admin/ResultsTab";

interface AdminDashboardProps {
  adminEmail: string;
  initialElection: Election | null;
  initialPositions: Position[];
  initialCandidates: Candidate[];
  initialVoters: EligibleVoter[];
  initialVotedVoterIds: string[];
  initialResults: ElectionResults | null;
}

type TabKey = "controls" | "positions" | "candidates" | "voters" | "results";

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "controls", label: "Voting Controls", icon: Settings },
  { key: "positions", label: "Positions", icon: ListChecks },
  { key: "candidates", label: "Candidates", icon: Users },
  { key: "voters", label: "Voters", icon: UserCheck },
  { key: "results", label: "Results", icon: BarChart3 },
];

export function AdminDashboard({
  adminEmail,
  initialElection,
  initialPositions,
  initialCandidates,
  initialVoters,
  initialVotedVoterIds,
  initialResults,
}: AdminDashboardProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [activeTab, setActiveTab] = useState<TabKey>("controls");
  const [election, setElection] = useState<Election | null>(initialElection);
  const [positions, setPositions] = useState<Position[]>(initialPositions);
  const [candidates, setCandidates] = useState<Candidate[]>(initialCandidates);
  const [voters, setVoters] = useState<EligibleVoter[]>(initialVoters);
  const [votedVoterIds, setVotedVoterIds] =
    useState<string[]>(initialVotedVoterIds);
  const [results, setResults] = useState<ElectionResults | null>(initialResults);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleNotify = useCallback(
    (type: "success" | "error", text: string) => {
      setNotification({ type, text });
    },
    []
  );

  const refreshAll = useCallback(async () => {
    const { data: elections } = await supabase
      .from("elections")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1);

    const latest = (elections?.[0] as Election | undefined) ?? null;
    setElection(latest);

    if (!latest) {
      setPositions([]);
      setCandidates([]);
      setVoters([]);
      setVotedVoterIds([]);
      setResults(null);
      return;
    }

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
        .eq("election_id", latest.id)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("candidates")
        .select("*")
        .eq("election_id", latest.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("eligible_voters")
        .select("*")
        .eq("election_id", latest.id)
        .order("roll_number", { ascending: true }),
      supabase
        .from("voting_participation")
        .select("voter_id")
        .eq("election_id", latest.id),
      supabase.rpc("get_election_results", { p_election_id: latest.id }),
    ]);

    setPositions((posData as Position[]) ?? []);
    setCandidates((candData as Candidate[]) ?? []);
    setVoters((voterData as EligibleVoter[]) ?? []);
    setVotedVoterIds(
      ((partData as { voter_id: string }[]) ?? []).map((p) => p.voter_id)
    );
    setResults((resData as ElectionResults) ?? null);
  }, [supabase]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  const totalVoters = voters.length;
  const totalVotes = votedVoterIds.length;
  const turnout =
    totalVoters > 0 ? Math.round((totalVotes / totalVoters) * 1000) / 10 : 0;

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">
              Admin Dashboard
            </h1>
            {election && <StatusBadge status={election.status} />}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Signed in as <span className="font-semibold">{adminEmail}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
            Positions
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
            {positions.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
            Candidates
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
            {candidates.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
            Eligible Voters
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">{totalVoters}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
            Votes Submitted
          </p>
          <p className="mt-1 text-xl font-bold text-indigo-600 sm:text-2xl">
            {totalVotes}{" "}
            <span className="text-xs font-medium text-slate-500">
              ({turnout}%)
            </span>
          </p>
        </div>
      </div>

      {/* Notification Banner */}
      {notification && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-sm ${
            notification.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {notification.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-600" />
            )}
            <span>{notification.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-xs font-semibold opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs + Panel */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex gap-2 overflow-x-auto border-b border-slate-100 pb-4">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          {activeTab === "controls" && (
            <ElectionControlsTab
              election={election}
              onRefresh={refreshAll}
              onNotify={handleNotify}
            />
          )}
          {activeTab === "positions" && (
            <PositionsTab
              election={election}
              positions={positions}
              hasVotes={totalVotes > 0}
              onRefresh={refreshAll}
              onNotify={handleNotify}
            />
          )}
          {activeTab === "candidates" && (
            <CandidatesTab
              election={election}
              positions={positions}
              candidates={candidates}
              onRefresh={refreshAll}
              onNotify={handleNotify}
            />
          )}
          {activeTab === "voters" && (
            <VotersTab
              election={election}
              voters={voters}
              votedVoterIds={votedVoterIds}
              onRefresh={refreshAll}
              onNotify={handleNotify}
            />
          )}
          {activeTab === "results" && (
            <ResultsTab
              election={election}
              positions={positions}
              results={results}
              onRefresh={refreshAll}
              onNotify={handleNotify}
            />
          )}
        </div>
      </div>
    </div>
  );
}
