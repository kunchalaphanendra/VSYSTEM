"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Candidate, Position } from "@/types/voting";
import { CandidateCard } from "@/components/CandidateCard";

interface CandidatesBrowserProps {
  positions: Position[];
  candidates: Candidate[];
}

export function CandidatesBrowser({
  positions,
  candidates,
}: CandidatesBrowserProps) {
  const [selectedPosition, setSelectedPosition] = useState<string>("all");
  const [query, setQuery] = useState("");

  const positionMap = useMemo(
    () => new Map(positions.map((p) => [p.id, p.title])),
    [positions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return candidates.filter((c) => {
      if (selectedPosition !== "all" && c.position_id !== selectedPosition) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.roll_number.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q)
      );
    });
  }, [candidates, selectedPosition, query]);

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedPosition("all")}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              selectedPosition === "all"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            All Positions ({candidates.length})
          </button>
          {positions.map((pos) => {
            const count = candidates.filter(
              (c) => c.position_id === pos.id
            ).length;
            return (
              <button
                key={pos.id}
                type="button"
                onClick={() => setSelectedPosition(pos.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedPosition === pos.id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {pos.title} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, roll no, dept..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {/* Candidate Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No candidates match your current filter.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((candidate) => (
            <CandidateCard
              key={candidate.id}
              candidate={candidate}
              positionTitle={positionMap.get(candidate.position_id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
