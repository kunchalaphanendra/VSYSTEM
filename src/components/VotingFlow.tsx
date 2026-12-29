"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  Candidate,
  Election,
  Position,
  VoterEligibilityResponse,
} from "@/types/voting";
import { StatusBadge } from "@/components/StatusBadge";

interface VotingFlowProps {
  election: Election;
  positions: Position[];
  candidates: Candidate[];
}

type Step = "verify" | "ballot" | "confirm" | "success";

export function VotingFlow({
  election,
  positions,
  candidates,
}: VotingFlowProps) {
  const supabase = useMemo(() => createClient(), []);
  const [step, setStep] = useState<Step>("verify");
  const [rollNumber, setRollNumber] = useState("");
  const [voterName, setVoterName] = useState<string>("");
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string>(
    "Your vote has been successfully submitted. Thank you for participating!"
  );

  const candidatesByPosition = useMemo(() => {
    const map = new Map<string, Candidate[]>();
    for (const pos of positions) {
      map.set(
        pos.id,
        candidates.filter((c) => c.position_id === pos.id)
      );
    }
    return map;
  }, [positions, candidates]);

  const allPositionsSelected =
    positions.length > 0 &&
    positions.every((pos) => Boolean(selections[pos.id]));

  async function handleVerifyRollNumber(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleaned = rollNumber.trim().toUpperCase();
    if (!cleaned) {
      setError("Please enter your roll number.");
      return;
    }

    setLoading(true);
    try {
      const { data, error: rpcError } = await supabase.rpc(
        "check_voter_eligibility",
        {
          p_election_id: election.id,
          p_roll_number: cleaned,
        }
      );

      if (rpcError) {
        setError(rpcError.message);
        return;
      }

      const result = data as VoterEligibilityResponse;
      if (!result.eligible) {
        setError(
          result.reason ?? "You are not eligible to vote in this election."
        );
        return;
      }

      setRollNumber(result.roll_number ?? cleaned);
      setVoterName(result.voter_name ?? "");
      setStep("ballot");
    } catch {
      setError("Unable to verify eligibility. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleSelectCandidate(positionId: string, candidateId: string) {
    setSelections((prev) => ({
      ...prev,
      [positionId]: candidateId,
    }));
  }

  function handleProceedToConfirm() {
    setError(null);
    if (!allPositionsSelected) {
      setError("Please select one candidate for every position before continuing.");
      return;
    }
    setStep("confirm");
  }

  async function handleSubmitVote() {
    setError(null);
    setLoading(true);

    try {
      const payload = positions.map((pos) => ({
        position_id: pos.id,
        candidate_id: selections[pos.id],
      }));

      const { data, error: rpcError } = await supabase.rpc("submit_vote", {
        p_election_id: election.id,
        p_roll_number: rollNumber,
        p_selections: payload,
      });

      if (rpcError) {
        setError(rpcError.message);
        return;
      }

      const res = data as { success?: boolean; message?: string } | null;
      if (res?.message) {
        setSuccessMessage(res.message);
      }
      setStep("success");
    } catch {
      setError("An unexpected error occurred while submitting your vote.");
    } finally {
      setLoading(false);
    }
  }

  // If election is not active, show clear status screen
  if (election.status !== "active") {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
          <Lock className="h-6 w-6" />
        </div>
        <div className="mt-4 flex justify-center">
          <StatusBadge status={election.status} />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          {election.status === "draft"
            ? "Voting Has Not Started Yet"
            : "Voting Is Now Closed"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {election.status === "draft"
            ? "The election is currently being prepared. Please check back once voting opens."
            : "Thank you for your interest. Voting for this election has ended."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Home
          </Link>
          {election.results_published && (
            <Link
              href="/election-info#results"
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              View Results
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Stepper Header */}
      {step !== "success" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                {election.title}
              </p>
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                {step === "verify" && "Step 1: Verify Your Roll Number"}
                {step === "ballot" && "Step 2: Cast Your Ballot"}
                {step === "confirm" && "Step 3: Confirm Your Selections"}
              </h1>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold sm:text-xs">
              <span
                className={`rounded-full px-2.5 py-1 ${
                  step === "verify"
                    ? "bg-indigo-600 text-white"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                1. Verify
              </span>
              <span className="text-slate-300">/</span>
              <span
                className={`rounded-full px-2.5 py-1 ${
                  step === "ballot"
                    ? "bg-indigo-600 text-white"
                    : step === "confirm"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                2. Ballot
              </span>
              <span className="text-slate-300">/</span>
              <span
                className={`rounded-full px-2.5 py-1 ${
                  step === "confirm"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                3. Confirm
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <p>{error}</p>
        </div>
      )}

      {/* Step 1: Roll Number Verification */}
      {step === "verify" && (
        <form
          onSubmit={handleVerifyRollNumber}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Student Voter Verification
              </h2>
              <p className="text-xs text-slate-500">
                Enter your official college roll number to verify eligibility.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <label
              htmlFor="roll-number"
              className="block text-sm font-semibold text-slate-700"
            >
              College Roll Number
            </label>
            <input
              id="roll-number"
              type="text"
              required
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="e.g. 22CS101"
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-base uppercase text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying Eligibility...
              </>
            ) : (
              <>
                Verify & Continue
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      )}

      {/* Step 2: Ballot Selection */}
      {step === "ballot" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/70 px-5 py-3 text-sm text-indigo-900">
            <span>
              Verified Voter:{" "}
              <strong className="font-mono">{rollNumber}</strong>
              {voterName ? ` (${voterName})` : ""}
            </span>
            <span className="text-xs font-semibold text-indigo-700">
              {Object.keys(selections).length} of {positions.length} selected
            </span>
          </div>

          {positions.map((pos) => {
            const posCandidates = candidatesByPosition.get(pos.id) ?? [];
            const selectedId = selections[pos.id];

            return (
              <div
                key={pos.id}
                className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
              >
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-lg font-bold text-slate-900">
                    {pos.title}
                  </h2>
                  {pos.description && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {pos.description}
                    </p>
                  )}
                </div>

                {posCandidates.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No candidates available for this position.
                  </p>
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {posCandidates.map((cand) => {
                      const isSelected = selectedId === cand.id;
                      const initials = cand.name
                        .split(" ")
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((p) => p[0]?.toUpperCase())
                        .join("");

                      return (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => handleSelectCandidate(pos.id, cand.id)}
                          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                            isSelected
                              ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          {cand.photo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={cand.photo_url}
                              alt={cand.name}
                              className="h-14 w-14 shrink-0 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-base font-bold text-indigo-700">
                              {initials || "C"}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-slate-900">
                              {cand.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {cand.roll_number}
                              {cand.department ? ` • ${cand.department}` : ""}
                            </p>
                          </div>

                          <div
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                              isSelected
                                ? "border-indigo-600 bg-indigo-600 text-white"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {isSelected && <Check className="h-3.5 w-3.5" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => {
                setStep("verify");
                setError(null);
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            <button
              type="button"
              disabled={!allPositionsSelected}
              onClick={handleProceedToConfirm}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              Review & Confirm
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Confirmation Screen */}
      {step === "confirm" && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Confirm Your Ballot
              </h2>
              <p className="text-xs text-slate-500">
                Once submitted, your vote cannot be changed or resubmitted.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {positions.map((pos) => {
              const cand = candidates.find((c) => c.id === selections[pos.id]);
              return (
                <div
                  key={pos.id}
                  className="flex flex-col gap-1 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <span className="text-sm font-medium text-slate-600">
                    {pos.title}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {cand?.name}{" "}
                    <span className="font-mono text-xs font-normal text-slate-500">
                      ({cand?.roll_number})
                    </span>
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <button
              type="button"
              disabled={loading}
              onClick={() => setStep("ballot")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Edit Selections
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleSubmitVote}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting Vote...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm & Submit Vote
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Success */}
      {step === "success" && (
        <div className="rounded-3xl border border-emerald-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            Vote Recorded
          </h1>
          <p className="mt-3 text-base font-medium text-emerald-800">
            {successMessage}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Roll Number <span className="font-mono font-semibold">{rollNumber}</span>{" "}
            has been marked as voted.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link
              href="/"
              className="rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Return Home
            </Link>
            <Link
              href="/election-info"
              className="rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Election Info
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
