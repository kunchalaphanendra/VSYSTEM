export type ElectionStatus = "draft" | "active" | "closed";

export interface Election {
  id: string;
  title: string;
  welcome_message: string;
  description: string;
  instructions: string;
  status: ElectionStatus;
  starts_at: string | null;
  ends_at: string | null;
  results_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Position {
  id: string;
  election_id: string;
  title: string;
  description: string;
  display_order: number;
  created_at: string;
}

export interface Candidate {
  id: string;
  election_id: string;
  position_id: string;
  name: string;
  roll_number: string;
  department: string;
  description: string;
  photo_url: string | null;
  created_at: string;
}

export interface EligibleVoter {
  id: string;
  election_id: string;
  roll_number: string;
  student_name: string;
  created_at: string;
}

export interface VoterEligibilityResponse {
  eligible: boolean;
  has_voted: boolean;
  voter_name?: string;
  roll_number?: string;
  reason: string | null;
}

export interface CandidateResult {
  candidate_id: string;
  position_id: string;
  name: string;
  roll_number: string;
  department: string;
  photo_url: string | null;
  position_title: string;
  display_order: number;
  vote_count: number;
}

export interface ElectionResults {
  published: boolean;
  total_eligible_voters: number;
  total_votes_submitted: number;
  turnout_percentage: number;
  candidates: CandidateResult[];
}
