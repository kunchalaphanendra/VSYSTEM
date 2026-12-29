import type { Candidate } from "@/types/voting";
import { GraduationCap, Hash } from "lucide-react";

interface CandidateCardProps {
  candidate: Candidate;
  positionTitle?: string;
}

export function CandidateCard({ candidate, positionTitle }: CandidateCardProps) {
  const initials = candidate.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-slate-100 to-indigo-50">
        {candidate.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={candidate.photo_url}
            alt={candidate.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-700">
              {initials || "C"}
            </div>
          </div>
        )}
        {positionTitle && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-indigo-700 shadow-sm backdrop-blur-sm">
            {positionTitle}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-slate-900">{candidate.name}</h3>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-mono font-medium text-slate-700">
            <Hash className="h-3 w-3 text-slate-400" />
            {candidate.roll_number}
          </span>
          {candidate.department && (
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-1 font-medium text-indigo-700">
              <GraduationCap className="h-3.5 w-3.5" />
              {candidate.department}
            </span>
          )}
        </div>

        {candidate.description && (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {candidate.description}
          </p>
        )}
      </div>
    </div>
  );
}
