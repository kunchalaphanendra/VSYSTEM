-- ============================================================================
-- Migration 002: Link votes & vote_selections to eligible_voters (roll_number)
-- Run this in your Supabase SQL Editor to enable viewing/editing votes by roll_number
-- ============================================================================

-- 1. Add voter_id and roll_number to votes
ALTER TABLE public.votes
  ADD COLUMN IF NOT EXISTS voter_id UUID REFERENCES public.eligible_voters(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS roll_number TEXT;

-- 2. Add voter_id and roll_number to vote_selections
ALTER TABLE public.vote_selections
  ADD COLUMN IF NOT EXISTS voter_id UUID REFERENCES public.eligible_voters(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS roll_number TEXT;

CREATE INDEX IF NOT EXISTS idx_votes_voter ON public.votes(election_id, voter_id);
CREATE INDEX IF NOT EXISTS idx_vote_selections_roll ON public.vote_selections(election_id, roll_number);

-- 3. Allow authenticated admins to update vote_selections if needed
DROP POLICY IF EXISTS "Admins can update vote selections" ON public.vote_selections;
CREATE POLICY "Admins can update vote selections"
  ON public.vote_selections FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- 4. Update submit_vote RPC to store voter_id and roll_number on votes & vote_selections
CREATE OR REPLACE FUNCTION public.submit_vote(
  p_election_id UUID,
  p_roll_number TEXT,
  p_selections JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_roll TEXT := upper(trim(COALESCE(p_roll_number, '')));
  v_election public.elections%ROWTYPE;
  v_voter public.eligible_voters%ROWTYPE;
  v_vote_id UUID;
  v_expected_positions INTEGER;
  v_provided_positions INTEGER;
  v_item JSONB;
  v_pos_id UUID;
  v_cand_id UUID;
  v_valid_candidate BOOLEAN;
BEGIN
  IF v_roll = '' THEN
    RAISE EXCEPTION 'Roll number is required.';
  END IF;

  IF p_selections IS NULL OR jsonb_typeof(p_selections) <> 'array' THEN
    RAISE EXCEPTION 'Invalid selections payload.';
  END IF;

  SELECT * INTO v_election
  FROM public.elections
  WHERE id = p_election_id
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Election not found.';
  END IF;

  IF v_election.status <> 'active' THEN
    RAISE EXCEPTION 'Voting is not currently active for this election.';
  END IF;

  IF v_election.starts_at IS NOT NULL AND now() < v_election.starts_at THEN
    RAISE EXCEPTION 'Voting has not started yet.';
  END IF;

  IF v_election.ends_at IS NOT NULL AND now() > v_election.ends_at THEN
    RAISE EXCEPTION 'The voting window has ended.';
  END IF;

  SELECT * INTO v_voter
  FROM public.eligible_voters
  WHERE election_id = p_election_id AND roll_number = v_roll
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Roll number is not eligible to vote in this election.';
  END IF;

  SELECT count(*) INTO v_expected_positions
  FROM public.positions
  WHERE election_id = p_election_id;

  IF v_expected_positions = 0 THEN
    RAISE EXCEPTION 'No positions configured for this election.';
  END IF;

  v_provided_positions := jsonb_array_length(p_selections);
  IF v_provided_positions <> v_expected_positions THEN
    RAISE EXCEPTION 'You must select one candidate for each position.';
  END IF;

  BEGIN
    INSERT INTO public.voting_participation (election_id, voter_id)
    VALUES (p_election_id, v_voter.id);
  EXCEPTION
    WHEN unique_violation THEN
      RAISE EXCEPTION 'You have already voted in this election.';
  END;

  INSERT INTO public.votes (election_id, voter_id, roll_number)
  VALUES (p_election_id, v_voter.id, v_voter.roll_number)
  RETURNING id INTO v_vote_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_selections)
  LOOP
    v_pos_id := (v_item->>'position_id')::UUID;
    v_cand_id := (v_item->>'candidate_id')::UUID;

    SELECT EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = v_cand_id
        AND c.position_id = v_pos_id
        AND c.election_id = p_election_id
    ) INTO v_valid_candidate;

    IF NOT v_valid_candidate THEN
      RAISE EXCEPTION 'Invalid candidate selection detected.';
    END IF;

    INSERT INTO public.vote_selections (
      vote_id,
      election_id,
      voter_id,
      roll_number,
      position_id,
      candidate_id
    )
    VALUES (
      v_vote_id,
      p_election_id,
      v_voter.id,
      v_voter.roll_number,
      v_pos_id,
      v_cand_id
    );
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Your vote has been successfully submitted. Thank you for participating!'
  );
END;
$$;

-- 5. Readable SQL View for Supabase Table Editor / SQL Editor
CREATE OR REPLACE VIEW public.voter_ballot_details
WITH (security_invoker = true) AS
SELECT
  vs.id AS selection_id,
  e.title AS election_title,
  COALESCE(ev.roll_number, vs.roll_number) AS roll_number,
  ev.student_name,
  p.title AS position_title,
  c.name AS voted_candidate_name,
  c.roll_number AS candidate_roll_number,
  vs.candidate_id,
  vs.position_id,
  vs.election_id,
  v.created_at AS voted_at
FROM public.vote_selections vs
JOIN public.votes v ON v.id = vs.vote_id
LEFT JOIN public.eligible_voters ev ON ev.id = vs.voter_id
JOIN public.positions p ON p.id = vs.position_id
JOIN public.candidates c ON c.id = vs.candidate_id
JOIN public.elections e ON e.id = vs.election_id;
