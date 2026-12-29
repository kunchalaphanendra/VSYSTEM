-- ============================================================================
-- College Voting System - Supabase PostgreSQL Schema, RLS Policies & RPCs
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard)
-- ============================================================================

-- Enable pgcrypto if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Elections Table
CREATE TABLE IF NOT EXISTS public.elections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  welcome_message TEXT NOT NULL DEFAULT 'Welcome to the Student Council Elections',
  description TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT '1. Enter your college roll number to verify eligibility.\n2. Select one candidate for each position.\n3. Review your choices and confirm to submit your vote.',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'closed')),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  results_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Positions Table
CREATE TABLE IF NOT EXISTS public.positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES public.elections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Candidates Table
CREATE TABLE IF NOT EXISTS public.candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES public.elections(id) ON DELETE CASCADE,
  position_id UUID NOT NULL REFERENCES public.positions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  roll_number TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Eligible Voters Table
CREATE TABLE IF NOT EXISTS public.eligible_voters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES public.elections(id) ON DELETE CASCADE,
  roll_number TEXT NOT NULL,
  student_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_eligible_voter_per_election UNIQUE (election_id, roll_number)
);

-- Normalize roll_number to uppercase & trimmed on insert/update
CREATE OR REPLACE FUNCTION public.normalize_voter_roll_number()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.roll_number := upper(trim(NEW.roll_number));
  IF NEW.roll_number = '' THEN
    RAISE EXCEPTION 'Roll number cannot be empty';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_normalize_voter_roll_number ON public.eligible_voters;
CREATE TRIGGER trg_normalize_voter_roll_number
BEFORE INSERT OR UPDATE ON public.eligible_voters
FOR EACH ROW
EXECUTE FUNCTION public.normalize_voter_roll_number();

-- 5. Voting Participation Table (tracks WHO voted, separated from ballot choices)
CREATE TABLE IF NOT EXISTS public.voting_participation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES public.elections(id) ON DELETE CASCADE,
  voter_id UUID NOT NULL REFERENCES public.eligible_voters(id) ON DELETE CASCADE,
  voted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_vote_per_election_voter UNIQUE (election_id, voter_id)
);

-- 6. Votes Table
CREATE TABLE IF NOT EXISTS public.votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES public.elections(id) ON DELETE CASCADE,
  voter_id UUID REFERENCES public.eligible_voters(id) ON DELETE CASCADE,
  roll_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Vote Selections Table
CREATE TABLE IF NOT EXISTS public.vote_selections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vote_id UUID NOT NULL REFERENCES public.votes(id) ON DELETE CASCADE,
  election_id UUID NOT NULL REFERENCES public.elections(id) ON DELETE CASCADE,
  voter_id UUID REFERENCES public.eligible_voters(id) ON DELETE CASCADE,
  roll_number TEXT,
  position_id UUID NOT NULL REFERENCES public.positions(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  CONSTRAINT unique_selection_per_vote_position UNIQUE (vote_id, position_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_positions_election ON public.positions(election_id, display_order);
CREATE INDEX IF NOT EXISTS idx_candidates_position ON public.candidates(position_id);
CREATE INDEX IF NOT EXISTS idx_candidates_election ON public.candidates(election_id);
CREATE INDEX IF NOT EXISTS idx_eligible_voters_lookup ON public.eligible_voters(election_id, roll_number);
CREATE INDEX IF NOT EXISTS idx_participation_election ON public.voting_participation(election_id, voter_id);
CREATE INDEX IF NOT EXISTS idx_vote_selections_candidate ON public.vote_selections(election_id, candidate_id);

-- Auto-update updated_at on elections
CREATE OR REPLACE FUNCTION public.update_elections_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_elections_updated_at ON public.elections;
CREATE TRIGGER trg_elections_updated_at
BEFORE UPDATE ON public.elections
FOR EACH ROW
EXECUTE FUNCTION public.update_elections_updated_at();

-- Prevent deleting positions once voting has started or votes exist
CREATE OR REPLACE FUNCTION public.prevent_position_delete_after_voting_starts()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_status TEXT;
  v_vote_count INTEGER;
BEGIN
  SELECT status INTO v_status FROM public.elections WHERE id = OLD.election_id;
  IF v_status IN ('active', 'closed') THEN
    RAISE EXCEPTION 'Positions cannot be deleted after voting has started.';
  END IF;

  SELECT count(*) INTO v_vote_count FROM public.voting_participation WHERE election_id = OLD.election_id;
  IF v_vote_count > 0 THEN
    RAISE EXCEPTION 'Positions cannot be deleted because votes have already been cast.';
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_position_delete ON public.positions;
CREATE TRIGGER trg_prevent_position_delete
BEFORE DELETE ON public.positions
FOR EACH ROW
EXECUTE FUNCTION public.prevent_position_delete_after_voting_starts();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.elections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eligible_voters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voting_participation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vote_selections ENABLE ROW LEVEL SECURITY;

-- Public read access for elections, positions, and candidates
DROP POLICY IF EXISTS "Public can read elections" ON public.elections;
CREATE POLICY "Public can read elections"
  ON public.elections FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can manage elections" ON public.elections;
CREATE POLICY "Admins can manage elections"
  ON public.elections FOR ALL
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Public can read positions" ON public.positions;
CREATE POLICY "Public can read positions"
  ON public.positions FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can manage positions" ON public.positions;
CREATE POLICY "Admins can manage positions"
  ON public.positions FOR ALL
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Public can read candidates" ON public.candidates;
CREATE POLICY "Public can read candidates"
  ON public.candidates FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can manage candidates" ON public.candidates;
CREATE POLICY "Admins can manage candidates"
  ON public.candidates FOR ALL
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Admin-only access to eligible_voters (students verify via RPC only)
DROP POLICY IF EXISTS "Admins can manage eligible voters" ON public.eligible_voters;
CREATE POLICY "Admins can manage eligible voters"
  ON public.eligible_voters FOR ALL
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Admin-only read access to voting_participation (inserts happen via submit_vote RPC)
DROP POLICY IF EXISTS "Admins can read participation" ON public.voting_participation;
CREATE POLICY "Admins can read participation"
  ON public.voting_participation FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Admin-only read access to votes and vote_selections (inserts happen via submit_vote RPC)
DROP POLICY IF EXISTS "Admins can read votes" ON public.votes;
CREATE POLICY "Admins can read votes"
  ON public.votes FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admins can read vote selections" ON public.vote_selections;
CREATE POLICY "Admins can read vote selections"
  ON public.vote_selections FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- ============================================================================
-- Secure RPC Functions
-- ============================================================================

-- 1. Check Voter Eligibility & Voting Status
CREATE OR REPLACE FUNCTION public.check_voter_eligibility(
  p_election_id UUID,
  p_roll_number TEXT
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
  v_has_voted BOOLEAN;
BEGIN
  IF v_roll = '' THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'has_voted', false,
      'reason', 'Please enter a valid roll number.'
    );
  END IF;

  SELECT * INTO v_election FROM public.elections WHERE id = p_election_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'has_voted', false,
      'reason', 'Election not found.'
    );
  END IF;

  IF v_election.status <> 'active' THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'has_voted', false,
      'reason', CASE
        WHEN v_election.status = 'draft' THEN 'Voting has not started yet.'
        ELSE 'Voting has closed for this election.'
      END
    );
  END IF;

  IF v_election.starts_at IS NOT NULL AND now() < v_election.starts_at THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'has_voted', false,
      'reason', 'Voting has not started yet.'
    );
  END IF;

  IF v_election.ends_at IS NOT NULL AND now() > v_election.ends_at THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'has_voted', false,
      'reason', 'The voting window for this election has ended.'
    );
  END IF;

  SELECT * INTO v_voter
  FROM public.eligible_voters
  WHERE election_id = p_election_id AND roll_number = v_roll;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'has_voted', false,
      'reason', 'Roll number is not registered as an eligible voter for this election.'
    );
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.voting_participation
    WHERE election_id = p_election_id AND voter_id = v_voter.id
  ) INTO v_has_voted;

  IF v_has_voted THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'has_voted', true,
      'voter_name', v_voter.student_name,
      'roll_number', v_voter.roll_number,
      'reason', 'This roll number has already submitted a vote for this election.'
    );
  END IF;

  RETURN jsonb_build_object(
    'eligible', true,
    'has_voted', false,
    'voter_name', v_voter.student_name,
    'roll_number', v_voter.roll_number,
    'reason', null
  );
END;
$$;

-- 2. Atomic, Duplicate-Proof Vote Submission
-- p_selections format: [{"position_id": "...", "candidate_id": "..."}, ...]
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

  -- Lock election row to verify active status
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

  -- Lock voter row to prevent concurrent submissions for the same roll number
  SELECT * INTO v_voter
  FROM public.eligible_voters
  WHERE election_id = p_election_id AND roll_number = v_roll
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Roll number is not eligible to vote in this election.';
  END IF;

  -- Verify every position in the election has exactly one selection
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

  -- Record participation FIRST; unique constraint (election_id, voter_id) guarantees 1 vote per voter
  BEGIN
    INSERT INTO public.voting_participation (election_id, voter_id)
    VALUES (p_election_id, v_voter.id);
  EXCEPTION
    WHEN unique_violation THEN
      RAISE EXCEPTION 'You have already voted in this election.';
  END;

  -- Create vote linked to voter
  INSERT INTO public.votes (election_id, voter_id, roll_number)
  VALUES (p_election_id, v_voter.id, v_voter.roll_number)
  RETURNING id INTO v_vote_id;

  -- Validate and insert each selection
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

    INSERT INTO public.vote_selections (vote_id, election_id, voter_id, roll_number, position_id, candidate_id)
    VALUES (v_vote_id, p_election_id, v_voter.id, v_voter.roll_number, v_pos_id, v_cand_id);
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Your vote has been successfully submitted. Thank you for participating!'
  );
END;
$$;

-- 3. Secure Election Results & Turnout RPC
-- Accessible to authenticated admins anytime, and to the public only when results_published = true
CREATE OR REPLACE FUNCTION public.get_election_results(p_election_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_election public.elections%ROWTYPE;
  v_total_voters INTEGER;
  v_total_votes INTEGER;
  v_turnout NUMERIC;
  v_results JSONB;
BEGIN
  SELECT * INTO v_election FROM public.elections WHERE id = p_election_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Election not found.';
  END IF;

  IF auth.uid() IS NULL AND NOT v_election.results_published THEN
    RETURN jsonb_build_object(
      'published', false,
      'total_eligible_voters', 0,
      'total_votes_submitted', 0,
      'turnout_percentage', 0,
      'candidates', '[]'::jsonb
    );
  END IF;

  SELECT count(*) INTO v_total_voters
  FROM public.eligible_voters WHERE election_id = p_election_id;

  SELECT count(*) INTO v_total_votes
  FROM public.voting_participation WHERE election_id = p_election_id;

  IF v_total_voters > 0 THEN
    v_turnout := round((v_total_votes::numeric / v_total_voters::numeric) * 100, 1);
  ELSE
    v_turnout := 0;
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_results
  FROM (
    SELECT
      c.id AS candidate_id,
      c.position_id,
      c.name,
      c.roll_number,
      c.department,
      c.photo_url,
      p.title AS position_title,
      p.display_order,
      COUNT(vs.id)::INTEGER AS vote_count
    FROM public.candidates c
    JOIN public.positions p ON p.id = c.position_id
    LEFT JOIN public.vote_selections vs ON vs.candidate_id = c.id
    WHERE c.election_id = p_election_id
    GROUP BY c.id, c.position_id, c.name, c.roll_number, c.department, c.photo_url, p.title, p.display_order
    ORDER BY p.display_order ASC, vote_count DESC, c.name ASC
  ) t;

  RETURN jsonb_build_object(
    'published', v_election.results_published,
    'total_eligible_voters', v_total_voters,
    'total_votes_submitted', v_total_votes,
    'turnout_percentage', v_turnout,
    'candidates', v_results
  );
END;
$$;

-- Grant execute permissions on RPCs
GRANT EXECUTE ON FUNCTION public.check_voter_eligibility(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_vote(UUID, TEXT, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_election_results(UUID) TO anon, authenticated;

-- 4. Reset Voting RPC (Admin only)
CREATE OR REPLACE FUNCTION public.reset_election_votes(p_election_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: Admin authentication required.';
  END IF;

  DELETE FROM public.vote_selections WHERE election_id = p_election_id;
  DELETE FROM public.votes WHERE election_id = p_election_id;
  DELETE FROM public.voting_participation WHERE election_id = p_election_id;

  UPDATE public.elections
  SET status = 'draft',
      results_published = false
  WHERE id = p_election_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'All votes have been cleared and the election has been reset to Draft.'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.reset_election_votes(UUID) TO authenticated;

-- ============================================================================
-- Storage Bucket for Candidate Photos
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('candidate-photos', 'candidate-photos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view candidate photos" ON storage.objects;
CREATE POLICY "Public can view candidate photos"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'candidate-photos');

DROP POLICY IF EXISTS "Admins can upload candidate photos" ON storage.objects;
CREATE POLICY "Admins can upload candidate photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'candidate-photos' AND auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admins can update candidate photos" ON storage.objects;
CREATE POLICY "Admins can update candidate photos"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'candidate-photos' AND auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admins can delete candidate photos" ON storage.objects;
CREATE POLICY "Admins can delete candidate photos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'candidate-photos' AND auth.uid() IS NOT NULL);
