# UniKate — Entity Relationship (ER) Diagram

Generated directly from [consolidated_schema.sql](file:///c:/Users/Basavaraj/OneDrive/Desktop/UniKate/supabase/consolidated_schema.sql).

```mermaid
erDiagram
    profiles {
        uuid id PK
        text role
        text full_name
        text email
        text phone
        text avatar_url
        boolean onboarding_completed
    }

    student_profiles {
        uuid user_id PK
        text institution
        text university
        text degree
        text specialization
        int graduation_year
        numeric cgpa
        boolean passport_public
        text passport_slug
        int profile_completion_score
    }

    education_records {
        uuid id PK
        uuid student_id FK
        text level
        text institution
        text degree
        numeric score_value
    }

    student_skills {
        uuid id PK
        uuid student_id FK
        text skill_name
        text normalized_name
        text category
        text proficiency_level
        text source
    }

    certifications {
        uuid id PK
        uuid student_id FK
        uuid document_id FK
        text title
        text issuing_organization
    }

    internships {
        uuid id PK
        uuid student_id FK
        text company_name
        text role_title
        date start_date
        date end_date
    }

    projects {
        uuid id PK
        uuid student_id FK
        text title
        text summary
        text_array tech_stack
    }

    achievements {
        uuid id PK
        uuid student_id FK
        text title
        text category
        text issuer
    }

    documents {
        uuid id PK
        uuid student_id FK
        text category
        text title
        text storage_bucket
        text storage_path
    }

    document_sharing_requests {
        uuid id PK
        uuid student_id FK
        uuid company_id FK
        uuid document_id FK
        uuid application_id FK
        uuid requested_by FK
        text status
        timestamptz requested_expires_at
    }

    document_permissions {
        uuid id PK
        uuid document_id FK
        uuid student_id FK
        uuid company_id FK
        uuid request_id FK
        uuid application_id FK
        uuid granted_by FK
        timestamptz expires_at
        timestamptz revoked_at
    }

    document_access_logs {
        uuid id PK
        uuid document_id FK
        uuid student_id FK
        uuid accessor_id FK
        uuid company_id FK
        uuid permission_id FK
        text action
    }

    companies {
        uuid id PK
        uuid created_by FK
        text name
        text industry
        text verification_status
    }

    company_members {
        uuid id PK
        uuid company_id FK
        uuid user_id FK
        text role
    }

    company_invitations {
        uuid id PK
        uuid company_id FK
        uuid invited_by FK
        uuid accepted_by FK
        text email
        text status
    }

    jobs {
        uuid id PK
        uuid company_id FK
        uuid created_by FK
        text title
        text employment_type
        text workplace_type
        numeric min_cgpa
        text status
    }

    job_assignments {
        uuid id PK
        uuid job_id FK
        uuid user_id FK
        uuid assigned_by FK
    }

    job_eligible_courses {
        uuid id PK
        uuid job_id FK
        text degree
        text specialization
    }

    job_required_skills {
        uuid id PK
        uuid job_id FK
        text skill_name
        text normalized_name
        boolean is_mandatory
        numeric weight
    }

    saved_jobs {
        uuid id PK
        uuid student_id FK
        uuid job_id FK
    }

    applications {
        uuid id PK
        uuid job_id FK
        uuid student_id FK
        uuid resume_document_id FK
        text status
    }

    application_status_history {
        uuid id PK
        uuid application_id FK
        uuid changed_by FK
        text from_status
        text to_status
    }

    job_compatibility_results {
        uuid id PK
        uuid job_id FK
        uuid student_id FK
        boolean is_eligible
        numeric total_score
    }

    learning_generation_requests {
        uuid id PK
        uuid student_id FK
        uuid source_document_id FK
        uuid linked_job_id FK
        text source_type
        text topic_prompt
        text status
    }

    generated_videos {
        uuid id PK
        uuid request_id FK
        uuid student_id FK
        text title
        jsonb storyboard_json
        int duration_seconds
        text video_path
    }

    quizzes {
        uuid id PK
        uuid video_id FK
        uuid student_id FK
        text title
        int question_count
    }

    quiz_questions {
        uuid id PK
        uuid quiz_id FK
        int question_order
        text prompt
        jsonb options
    }

    quiz_question_answers {
        uuid question_id PK
        int correct_option_index
        text explanation
    }

    quiz_attempts {
        uuid id PK
        uuid quiz_id FK
        uuid student_id FK
        numeric score_percent
    }

    quiz_answers {
        uuid id PK
        uuid attempt_id FK
        uuid question_id FK
        int selected_option_index
        boolean is_correct
    }

    interview_panels {
        uuid id PK
        uuid company_id FK
        uuid job_id FK
        uuid created_by FK
        text title
    }

    panel_members {
        uuid id PK
        uuid panel_id FK
        uuid user_id FK
    }

    interview_sessions {
        uuid id PK
        uuid company_id FK
        uuid job_id FK
        uuid application_id FK
        uuid panel_id FK
        uuid student_id FK
        uuid primary_interviewer_id FK
        text queue_status
        int queue_position
        timestamptz scheduled_start
    }

    interview_consent_records {
        uuid id PK
        uuid session_id FK
        uuid student_id FK
        boolean monitoring_consented
        boolean accommodation_requested
    }

    integrity_events {
        uuid id PK
        uuid session_id FK
        uuid student_id FK
        text event_type
        int duration_seconds
    }

    interview_feedback {
        uuid id PK
        uuid session_id FK
        uuid interviewer_id FK
        text recommendation
        boolean share_with_student
    }

    notifications {
        uuid id PK
        uuid user_id FK
        text title
        boolean is_read
    }

    audit_logs {
        uuid id PK
        uuid actor_id FK
        uuid company_id FK
        text action
    }

    %% Identity & Student Portfolio
    profiles ||--o| student_profiles : "has profile"
    profiles ||--o{ education_records : "logs"
    profiles ||--o{ student_skills : "lists"
    profiles ||--o{ certifications : "earns"
    profiles ||--o{ internships : "completes"
    profiles ||--o{ projects : "builds"
    profiles ||--o{ achievements : "wins"
    profiles ||--o{ notifications : "receives"
    profiles ||--o{ audit_logs : "triggers"

    %% Document Vault & Consent Sharing
    profiles ||--o{ documents : "owns"
    documents ||--o{ certifications : "evidences"
    profiles ||--o{ document_sharing_requests : "receives"
    companies ||--o{ document_sharing_requests : "requests"
    applications ||--o{ document_sharing_requests : "context"
    documents ||--o{ document_sharing_requests : "targets"
    documents ||--o{ document_permissions : "grants"
    companies ||--o{ document_permissions : "holds"
    document_sharing_requests ||--o{ document_permissions : "creates"
    documents ||--o{ document_access_logs : "audited in"
    document_permissions ||--o{ document_access_logs : "authorizes"

    %% Companies, Jobs & Matching
    profiles ||--o{ companies : "creates"
    companies ||--o{ company_members : "employs"
    profiles ||--o{ company_members : "belongs to"
    companies ||--o{ company_invitations : "invites"
    companies ||--o{ jobs : "publishes"
    jobs ||--o{ job_assignments : "assigns"
    jobs ||--o{ job_eligible_courses : "requires"
    jobs ||--o{ job_required_skills : "evaluates"
    jobs ||--o{ saved_jobs : "bookmarked in"
    profiles ||--o{ saved_jobs : "saves"
    jobs ||--o{ applications : "receives"
    profiles ||--o{ applications : "submits"
    documents ||--o{ applications : "resume attached"
    applications ||--o{ application_status_history : "tracks"
    jobs ||--o{ job_compatibility_results : "scored for"
    profiles ||--o{ job_compatibility_results : "matched with"

    %% AI Learning Studio & Quizzes
    profiles ||--o{ learning_generation_requests : "submits"
    documents ||--o{ learning_generation_requests : "source PDF"
    jobs ||--o{ learning_generation_requests : "skill gap for"
    learning_generation_requests ||--o| generated_videos : "produces"
    generated_videos ||--o| quizzes : "has quiz"
    quizzes ||--|{ quiz_questions : "contains"
    quiz_questions ||--|| quiz_question_answers : "server key"
    quizzes ||--o{ quiz_attempts : "attempted in"
    profiles ||--o{ quiz_attempts : "takes"
    quiz_attempts ||--|{ quiz_answers : "records"
    quiz_questions ||--o{ quiz_answers : "answered by"

    %% Interview Scheduling, Queue, WebRTC & Integrity
    companies ||--o{ interview_panels : "defines"
    jobs ||--o{ interview_panels : "linked panel"
    interview_panels ||--|{ panel_members : "includes"
    profiles ||--o{ panel_members : "serves on"
    companies ||--o{ interview_sessions : "hosts"
    jobs ||--o{ interview_sessions : "for job"
    applications ||--o{ interview_sessions : "schedules"
    interview_panels ||--o{ interview_sessions : "conducts"
    profiles ||--o{ interview_sessions : "candidate or interviewer"
    interview_sessions ||--o{ interview_consent_records : "records consent"
    interview_sessions ||--o{ integrity_events : "logs flags"
    interview_sessions ||--o| interview_feedback : "evaluates"
```
