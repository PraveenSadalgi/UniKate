export type AppRole = "student" | "recruiter";

export type CompanyRole = "company_owner" | "hiring_manager" | "interviewer";

export type DocumentCategory =
  | "tenth_marksheet"
  | "twelfth_marksheet"
  | "diploma_certificate"
  | "semester_marksheet"
  | "degree_certificate"
  | "internship_certificate"
  | "course_completion_certificate"
  | "hackathon_certificate"
  | "achievement_certificate"
  | "resume"
  | "project_report"
  | "recommendation_letter"
  | "other";

export type DocumentStatus = "uploaded" | "under_review" | "archived";

export type DocumentRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "revoked"
  | "expired";

export type JobStatus = "draft" | "published" | "paused" | "closed";
export type EmploymentType = "full_time" | "internship" | "part_time" | "contract";
export type WorkplaceType = "on_site" | "hybrid" | "remote";

export type ApplicationStatus =
  | "applied"
  | "under_review"
  | "shortlisted"
  | "interview_scheduled"
  | "interviewing"
  | "selected"
  | "rejected"
  | "withdrawn";

export type LearningStage =
  | "queued"
  | "extracting_content"
  | "generating_script"
  | "creating_storyboard"
  | "generating_narration"
  | "rendering_slides"
  | "composing_video"
  | "uploading_video"
  | "completed"
  | "failed";

export type InterviewStatus =
  | "scheduled"
  | "checked_in"
  | "waiting"
  | "up_next"
  | "in_progress"
  | "completed"
  | "no_show"
  | "cancelled"
  | "rescheduled";

export type IntegrityEventType =
  | "multiple_faces"
  | "face_not_visible"
  | "page_hidden"
  | "camera_interrupted"
  | "microphone_interrupted"
  | "network_disconnected";

export type RecommendationDecision = "strong_hire" | "hire" | "hold" | "no_hire";

export type InvitationStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "expired"
  | "revoked";

export type NotificationType =
  | "application_update"
  | "shortlisted"
  | "document_access_request"
  | "document_access_decision"
  | "interview_scheduled"
  | "interview_rescheduled"
  | "interview_queue_update"
  | "interview_result"
  | "video_generation_completed"
  | "video_generation_failed"
  | "company_invitation"
  | "system";

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  avatar_url: string | null;
  phone: string | null;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentProfileRow {
  user_id: string;
  headline: string | null;
  bio: string | null;
  institution: string | null;
  university: string | null;
  degree: string | null;
  specialization: string | null;
  current_semester: number | null;
  graduation_year: number | null;
  cgpa: number | null;
  percentage: number | null;
  github_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  career_interests: string[];
  preferred_roles: string[];
  preferred_locations: string[];
  soft_skills: string[];
  passport_public: boolean;
  passport_slug: string | null;
  passport_visible_sections: Record<string, boolean>;
  profile_completion_score: number;
  created_at: string;
  updated_at: string;
}

export interface CompanyRow {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  website: string | null;
  industry: string | null;
  description: string | null;
  company_size: string | null;
  headquarters: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  is_verified: boolean;
  verification_status: "unverified" | "pending" | "verified" | "rejected";
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CompanyMemberRow {
  id: string;
  company_id: string;
  user_id: string;
  role: CompanyRole;
  is_active: boolean;
  invited_by: string | null;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentRow {
  id: string;
  student_id: string;
  title: string;
  category: DocumentCategory;
  status: DocumentStatus;
  storage_bucket: "academic-documents" | "resumes";
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  ai_extraction_consent: boolean;
  ai_extracted_data: Record<string, unknown> | null;
  ai_extracted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobRow {
  id: string;
  company_id: string;
  created_by: string;
  title: string;
  description: string;
  responsibilities: string | null;
  employment_type: EmploymentType;
  workplace_type: WorkplaceType;
  location: string;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  vacancies: number;
  min_cgpa: number | null;
  min_percentage: number | null;
  min_experience_years: number;
  eligible_graduation_years: number[];
  application_deadline: string | null;
  campus_drive_info: string | null;
  interview_process_info: string | null;
  status: JobStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationRow {
  id: string;
  job_id: string;
  student_id: string;
  resume_document_id: string | null;
  cover_letter: string | null;
  status: ApplicationStatus;
  internal_remarks: string | null;
  submitted_at: string;
  updated_at: string;
}

export interface LearningGenerationRequestRow {
  id: string;
  student_id: string;
  source_type: "pdf" | "topic";
  topic_prompt: string;
  source_document_id: string | null;
  source_storage_bucket: "learning-inputs" | null;
  source_storage_path: string | null;
  explanation_level: "beginner" | "intermediate" | "advanced";
  language: string;
  target_duration_seconds: number;
  voice_id: string;
  linked_skill: string | null;
  linked_job_id: string | null;
  status: LearningStage;
  progress_percent: number;
  current_stage_message: string | null;
  error_message: string | null;
  retry_count: number;
  claimed_by: string | null;
  claimed_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InterviewSessionRow {
  id: string;
  company_id: string;
  job_id: string;
  application_id: string;
  panel_id: string | null;
  student_id: string;
  primary_interviewer_id: string;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  status: InterviewStatus;
  queue_position: number | null;
  instructions: string | null;
  room_code: string;
  checked_in_at: string | null;
  admitted_at: string | null;
  started_at: string | null;
  ended_at: string | null;
  reschedule_reason: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  action_url: string | null;
  metadata: Record<string, unknown>;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export const STORAGE_BUCKETS = {
  PRIVATE: {
    ACADEMIC_DOCUMENTS: "academic-documents",
    RESUMES: "resumes",
    LEARNING_INPUTS: "learning-inputs",
    LEARNING_VIDEOS: "learning-videos",
    LEARNING_THUMBNAILS: "learning-thumbnails",
    LEARNING_SUBTITLES: "learning-subtitles",
  },
  PUBLIC: {
    PROFILE_IMAGES: "profile-images",
    COMPANY_LOGOS: "company-logos",
  },
} as const;
