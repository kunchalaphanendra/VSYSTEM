-- ============================================================================
-- Migration 004: Edit votes in Supabase Table Editor by typing candidate_name
-- Run this in your Supabase SQL Editor
-- ============================================================================

-- 1. Add readable columns to vote_selections
ALTER TABLE public.vote_selections
  ADD COLUMN IF NOT EXISTS position_title TEXT,
  ADD COLUMN IF NOT EXISTS candidate_name TEXT;

-- 2. Backfill any existing vote_selections rows
UPDATE public.vote_selections vs
SET position_title = p.title,
    candidate_name = c.name
FROM public.positions p,
     public.candidates c
WHERE vs.position_id = p.id
  AND vs.candidate_id = c.id
  AND (vs.position_title IS NULL OR vs.candidate_name IS NULL);

-- 3. Trigger: Keep candidate_id and candidate_name in sync automatically
CREATE OR REPLACE FUNCTION public.sync_vote_selection_candidate()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_cand_id UUID;
  v_cand_name TEXT;
  v_pos_title TEXT;
BEGIN
  SELECT title INTO v_pos_title
  FROM public.positions
  WHERE id = NEW.position_id;
  NEW.position_title := COALESCE(v_pos_title, NEW.position_title);

  -- On INSERT, populate candidate_name from candidate_id
  IF TG_OP = 'INSERT' THEN
    SELECT name INTO v_cand_name
    FROM public.candidates
    WHERE id = NEW.candidate_id;
    NEW.candidate_name := v_cand_name;
    RETURN NEW;
  END IF;

  -- On UPDATE: if candidate_name was edited in Table Editor, look up candidate_id
  IF NEW.candidate_name IS DISTINCT FROM OLD.candidate_name THEN
    SELECT id, name INTO v_cand_id, v_cand_name
    FROM public.candidates
    WHERE position_id = NEW.position_id
      AND election_id = NEW.election_id
      AND lower(trim(name)) = lower(trim(NEW.candidate_name))
    LIMIT 1;

    IF v_cand_id IS NULL THEN
      RAISE EXCEPTION 'No candidate named "%" found for position "%".',
        NEW.candidate_name, NEW.position_title;
    END IF;

    NEW.candidate_id := v_cand_id;
    NEW.candidate_name := v_cand_name;
  ELSIF NEW.candidate_id IS DISTINCT FROM OLD.candidate_id THEN
    -- If candidate_id was edited directly, sync candidate_name
    SELECT name INTO v_cand_name
    FROM public.candidates
    WHERE id = NEW.candidate_id;
    NEW.candidate_name := v_cand_name;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_vote_selection_candidate ON public.vote_selections;
CREATE TRIGGER trg_sync_vote_selection_candidate
BEFORE INSERT OR UPDATE ON public.vote_selections
FOR EACH ROW
EXECUTE FUNCTION public.sync_vote_selection_candidate();
