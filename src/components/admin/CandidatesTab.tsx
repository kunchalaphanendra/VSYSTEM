"use client";

import { useState } from "react";
import { Edit2, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Candidate, Election, Position } from "@/types/voting";

interface CandidatesTabProps {
  election: Election | null;
  positions: Position[];
  candidates: Candidate[];
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", text: string) => void;
}

export function CandidatesTab({
  election,
  positions,
  candidates,
  onRefresh,
  onNotify,
}: CandidatesTabProps) {
  const supabase = createClient();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [positionId, setPositionId] = useState(positions[0]?.id ?? "");
  const [department, setDepartment] = useState("");
  const [description, setDescription] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  if (!election) {
    return (
      <p className="text-sm text-slate-500">
        Create an election first under Voting Controls.
      </p>
    );
  }

  if (positions.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Add at least one election position before adding candidates.
      </p>
    );
  }

  const positionMap = new Map(positions.map((p) => [p.id, p.title]));

  function startEdit(c: Candidate) {
    setEditingId(c.id);
    setName(c.name);
    setRollNumber(c.roll_number);
    setPositionId(c.position_id);
    setDepartment(c.department);
    setDescription(c.description);
    setPhotoUrl(c.photo_url);
    setPhotoFile(null);
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setRollNumber("");
    setPositionId(positions[0]?.id ?? "");
    setDepartment("");
    setDescription("");
    setPhotoUrl(null);
    setPhotoFile(null);
  }

  async function uploadPhoto(file: File): Promise<string> {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const fileName = `${election!.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from("candidate-photos")
      .upload(fileName, file, { upsert: true });

    if (error) throw error;

    const { data } = supabase.storage
      .from("candidate-photos")
      .getPublicUrl(fileName);
    return data.publicUrl;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!election) return;
    setSaving(true);
    try {
      let finalPhotoUrl = photoUrl;
      if (photoFile) {
        finalPhotoUrl = await uploadPhoto(photoFile);
      }

      const payload = {
        election_id: election.id,
        position_id: positionId || positions[0].id,
        name: name.trim(),
        roll_number: rollNumber.trim().toUpperCase(),
        department: department.trim(),
        description: description.trim(),
        photo_url: finalPhotoUrl,
      };

      if (editingId) {
        const { error } = await supabase
          .from("candidates")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
        onNotify("success", "Candidate updated.");
      } else {
        const { error } = await supabase.from("candidates").insert(payload);
        if (error) throw error;
        onNotify("success", "Candidate added.");
      }

      resetForm();
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save candidate."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setSaving(true);
    try {
      const { error } = await supabase.from("candidates").delete().eq("id", id);
      if (error) throw error;
      onNotify("success", "Candidate deleted.");
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to delete candidate."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4"
      >
        <h3 className="text-sm font-bold text-slate-900">
          {editingId ? "Edit Candidate" : "Add Candidate"}
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Candidate Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Roll Number
            </label>
            <input
              type="text"
              required
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="e.g. 22CS101"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm uppercase outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Election Position
            </label>
            <select
              value={positionId || positions[0]?.id}
              onChange={(e) => setPositionId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            >
              {positions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Department
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Computer Science"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Short Description / Manifesto
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Candidate goals and background..."
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Candidate Photograph
          </label>
          <label className="mt-1 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs text-slate-600 hover:border-indigo-400">
            <Upload className="h-4 w-4 text-indigo-600" />
            <span>
              {photoFile
                ? photoFile.name
                : photoUrl
                ? "Replace existing photo"
                : "Upload JPG/PNG photo"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <div className="flex gap-2">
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
            {editingId ? "Update Candidate" : "Add Candidate"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="space-y-3">
        {candidates.length === 0 ? (
          <p className="text-sm text-slate-500">No candidates added yet.</p>
        ) : (
          candidates.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-center gap-3.5">
                {c.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.photo_url}
                    alt={c.name}
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-sm font-bold text-indigo-700">
                    {c.name[0]?.toUpperCase() ?? "C"}
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{c.name}</h4>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                      {c.roll_number}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {positionMap.get(c.position_id) ?? "Position"}
                    </span>
                  </div>
                  {c.department && (
                    <p className="text-xs text-slate-500">{c.department}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(c)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(c.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
