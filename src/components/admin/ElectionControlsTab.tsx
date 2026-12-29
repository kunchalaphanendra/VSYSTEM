"use client";

import { useState } from "react";
import { Loader2, Play, RotateCcw, Save, Square } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Election, ElectionStatus } from "@/types/voting";

interface ElectionControlsTabProps {
  election: Election | null;
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", text: string) => void;
}

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export function ElectionControlsTab({
  election,
  onRefresh,
  onNotify,
}: ElectionControlsTabProps) {
  const supabase = createClient();

  const [title, setTitle] = useState(
    election?.title ?? "Student Council Election"
  );
  const [welcomeMessage, setWelcomeMessage] = useState(
    election?.welcome_message ?? "Welcome to the Annual Student Elections"
  );
  const [description, setDescription] = useState(election?.description ?? "");
  const [instructions, setInstructions] = useState(
    election?.instructions ??
      "1. Enter your college roll number to verify eligibility.\n2. Select one candidate for each position.\n3. Review your choices and confirm to submit your vote."
  );
  const [startsAt, setStartsAt] = useState(
    toLocalInput(election?.starts_at ?? null)
  );
  const [endsAt, setEndsAt] = useState(toLocalInput(election?.ends_at ?? null));
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        welcome_message: welcomeMessage.trim(),
        description: description.trim(),
        instructions: instructions.trim(),
        starts_at: startsAt ? new Date(startsAt).toISOString() : null,
        ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      };

      if (election) {
        const { error } = await supabase
          .from("elections")
          .update(payload)
          .eq("id", election.id);
        if (error) throw error;
        onNotify("success", "Election settings updated.");
      } else {
        const { error } = await supabase.from("elections").insert({
          ...payload,
          status: "draft",
        });
        if (error) throw error;
        onNotify("success", "Election created.");
      }
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save election."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(nextStatus: ElectionStatus) {
    if (!election) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("elections")
        .update({ status: nextStatus })
        .eq("id", election.id);
      if (error) throw error;
      onNotify(
        "success",
        nextStatus === "active"
          ? "Voting is now OPEN."
          : nextStatus === "closed"
          ? "Voting is now CLOSED."
          : "Election set to Draft."
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to update status."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleResetVoting() {
    if (!election) return;
    setSaving(true);
    try {
      const { error } = await supabase.rpc("reset_election_votes", {
        p_election_id: election.id,
      });
      if (error) throw error;
      setConfirmReset(false);
      onNotify(
        "success",
        "All votes have been cleared and the election has been reset to Draft."
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to reset voting."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {election && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Voting Status Controls
              </h3>
              <p className="text-xs text-slate-500">
                Start, close, or reset voting for this election.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {election.status !== "active" && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleStatusChange("active")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5" />
                  Start Voting
                </button>
              )}
              {election.status === "active" && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleStatusChange("closed")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
                >
                  <Square className="h-3.5 w-3.5" />
                  Close Voting
                </button>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Voting
              </button>
            </div>
          </div>

          {confirmReset && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
              <span>
                <strong>Confirm Reset:</strong> This will clear all submitted
                votes and reset the election to Draft (positions, candidates, and
                voters are kept).
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleResetVoting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3 w-3 animate-spin" />}
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSaveDetails} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Election Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Welcome Message
            </label>
            <input
              type="text"
              required
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Short Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief overview of this election..."
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Voting Instructions (one per line)
          </label>
          <textarea
            rows={4}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Start Date & Time (optional)
            </label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              End Date & Time (optional)
            </label>
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {election ? "Save Election Settings" : "Create Election"}
        </button>
      </form>
    </div>
  );
}
