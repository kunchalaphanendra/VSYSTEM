"use client";

import { useState } from "react";
import { Edit2, Loader2, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Election, Position } from "@/types/voting";

interface PositionsTabProps {
  election: Election | null;
  positions: Position[];
  hasVotes: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", text: string) => void;
}

export function PositionsTab({
  election,
  positions,
  hasVotes,
  onRefresh,
  onNotify,
}: PositionsTabProps) {
  const supabase = createClient();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState<number>(positions.length + 1);
  const [saving, setSaving] = useState(false);

  if (!election) {
    return (
      <p className="text-sm text-slate-500">
        Create an election first under Voting Controls.
      </p>
    );
  }

  const canDelete = election.status === "draft" && !hasVotes;

  function startEdit(pos: Position) {
    setEditingId(pos.id);
    setTitle(pos.title);
    setDescription(pos.description);
    setDisplayOrder(pos.display_order);
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setDisplayOrder(positions.length + 1);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!election) return;
    setSaving(true);
    try {
      if (editingId) {
        const { error } = await supabase
          .from("positions")
          .update({
            title: title.trim(),
            description: description.trim(),
            display_order: Number(displayOrder) || 0,
          })
          .eq("id", editingId);
        if (error) throw error;
        onNotify("success", "Position updated.");
      } else {
        const { error } = await supabase.from("positions").insert({
          election_id: election.id,
          title: title.trim(),
          description: description.trim(),
          display_order: Number(displayOrder) || 0,
        });
        if (error) throw error;
        onNotify("success", "Position added.");
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save position."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!canDelete) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("positions").delete().eq("id", id);
      if (error) throw error;
      onNotify("success", "Position deleted.");
      await onRefresh();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to delete position."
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
          {editingId ? "Edit Position" : "Add Election Position"}
        </h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Position Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. President, Vice President, Secretary"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Display Order
            </label>
            <input
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Description (optional)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Role responsibilities..."
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
          />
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
            {editingId ? "Update Position" : "Add Position"}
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

      <div className="space-y-2.5">
        {positions.length === 0 ? (
          <p className="text-sm text-slate-500">No positions added yet.</p>
        ) : (
          positions.map((pos) => (
            <div
              key={pos.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                    #{pos.display_order}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900">
                    {pos.title}
                  </h4>
                </div>
                {pos.description && (
                  <p className="mt-1 text-xs text-slate-500">
                    {pos.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(pos)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  disabled={!canDelete || saving}
                  title={
                    canDelete
                      ? "Delete position"
                      : "Positions cannot be deleted once voting has started"
                  }
                  onClick={() => handleDelete(pos.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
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
