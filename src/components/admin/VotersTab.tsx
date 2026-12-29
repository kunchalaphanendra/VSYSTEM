"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Election, EligibleVoter } from "@/types/voting";

interface VotersTabProps {
  election: Election | null;
  voters: EligibleVoter[];
  votedVoterIds: string[];
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", text: string) => void;
}

export function VotersTab({
  election,
  voters,
  votedVoterIds,
  onRefresh,
  onNotify,
}: VotersTabProps) {
  const supabase = createClient();

  const [rollNumber, setRollNumber] = useState("");
  const [studentName, setStudentName] = useState("");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const votedSet = useMemo(() => new Set(votedVoterIds), [votedVoterIds]);

  const filteredVoters = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return voters;
    return voters.filter(
      (v) =>
        v.roll_number.toLowerCase().includes(q) ||
        v.student_name.toLowerCase().includes(q)
    );
  }, [voters, search]);

  if (!election) {
    return (
      <p className="text-sm text-slate-500">
        Create an election first under Voting Controls.
      </p>
    );
  }

  async function handleAddSingle(e: React.FormEvent) {
    e.preventDefault();
    if (!election) return;
    const cleanedRoll = rollNumber.trim().toUpperCase();
    if (!cleanedRoll) return;

    setSaving(true);
    try {
      const { error } = await supabase.from("eligible_voters").insert({
        election_id: election.id,
        roll_number: cleanedRoll,
        student_name: studentName.trim(),
      });
      if (error) {
        if (error.code === "23505") {
          throw new Error(`Roll number ${cleanedRoll} is already registered.`);
        }
        throw error;
      }
      setRollNumber("");
      setStudentName("");
      onNotify("success", `Added voter ${cleanedRoll}.`);
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to add voter."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !election) return;

    setSaving(true);
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      const seen = new Set<string>();
      const rows: {
        election_id: string;
        roll_number: string;
        student_name: string;
      }[] = [];

      for (let i = 0; i < lines.length; i++) {
        const parts = lines[i].split(",").map((p) => p.replace(/^"|"$/g, "").trim());
        const rawRoll = parts[0]?.toUpperCase() ?? "";
        const rawName = parts[1] ?? "";

        // Skip common CSV header row
        if (
          i === 0 &&
          (rawRoll === "ROLL_NUMBER" ||
            rawRoll === "ROLLNUMBER" ||
            rawRoll === "ROLL NO" ||
            rawRoll === "ROLL")
        ) {
          continue;
        }

        if (!rawRoll || seen.has(rawRoll)) continue;
        seen.add(rawRoll);
        rows.push({
          election_id: election.id,
          roll_number: rawRoll,
          student_name: rawName,
        });
      }

      if (rows.length === 0) {
        throw new Error("No valid roll numbers found in the CSV file.");
      }

      const { error } = await supabase
        .from("eligible_voters")
        .upsert(rows, {
          onConflict: "election_id,roll_number",
          ignoreDuplicates: true,
        });

      if (error) throw error;

      onNotify(
        "success",
        `Processed ${rows.length} roll numbers from CSV (duplicates skipped).`
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to import CSV."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteVoter(id: string) {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("eligible_voters")
        .delete()
        .eq("id", id);
      if (error) throw error;
      onNotify("success", "Voter removed.");
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to remove voter."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Single Add */}
        <form
          onSubmit={handleAddSingle}
          className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900">
            Add Eligible Student
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="Roll Number (e.g. 22CS101)"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm uppercase outline-none focus:border-indigo-500"
            />
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Student Name (optional)"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            Add Roll Number
          </button>
        </form>

        {/* CSV Upload */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            Bulk CSV Upload
          </h3>
          <p className="text-xs text-slate-500">
            Upload a <code className="font-mono">.csv</code> file with{" "}
            <code className="font-mono">roll_number</code> (and optional{" "}
            <code className="font-mono">student_name</code> column). Duplicates
            are automatically ignored.
          </p>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-white px-4 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">
            <Upload className="h-4 w-4" />
            Select CSV File
            <input
              type="file"
              accept=".csv,text/csv"
              disabled={saving}
              onChange={handleCsvUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Voter List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900">
            Registered Voters ({voters.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search roll number or name..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {filteredVoters.length === 0 ? (
          <p className="text-sm text-slate-500">
            No registered voters found.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Roll Number</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVoters.map((v) => {
                  const hasVoted = votedSet.has(v.id);
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                        {v.roll_number}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {v.student_name || "—"}
                      </td>
                      <td className="px-4 py-3">
                        {hasVoted ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Voted
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={hasVoted || saving}
                          title={
                            hasVoted
                              ? "Cannot remove a voter who has already voted"
                              : "Remove voter"
                          }
                          onClick={() => handleDeleteVoter(v.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
