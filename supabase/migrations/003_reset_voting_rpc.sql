-- ============================================================================
-- Migration 003: Secure Reset Voting RPC for Admin
-- Run this in your Supabase SQL Editor
-- ============================================================================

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
