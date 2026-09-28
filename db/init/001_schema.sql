CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS engrams (
  engram_id UUID PRIMARY KEY,
  project_id TEXT NOT NULL,
  thread_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  schema_version TEXT NOT NULL DEFAULT '1.0',
  title TEXT NOT NULL,
  abstract TEXT NOT NULL,
  engram_json JSONB NOT NULL,
  engram_markdown TEXT NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  keywords TEXT[] NOT NULL DEFAULT '{}',
  retrieval_text TEXT NOT NULL,
  embedding_model TEXT NOT NULL DEFAULT 'local-deterministic-v1',
  embed VECTOR(256)
);

ALTER TABLE engrams
  ADD COLUMN IF NOT EXISTS owner_user_id UUID,
  ADD COLUMN IF NOT EXISTS visibility_scope TEXT NOT NULL DEFAULT 'private',
  ADD COLUMN IF NOT EXISTS source_session_id UUID,
  ADD COLUMN IF NOT EXISTS source_session_quality_score DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  ADD COLUMN IF NOT EXISTS access_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_accessed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS freshness_score DOUBLE PRECISION NOT NULL DEFAULT 1.0,
  ADD COLUMN IF NOT EXISTS freshness_last_computed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS useful_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS feedback_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS avg_relevance_feedback DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS contradiction_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deleted_by_user_id UUID,
  ADD COLUMN IF NOT EXISTS delete_reason TEXT,
  ADD COLUMN IF NOT EXISTS updated_by_user_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'engrams_visibility_scope_check'
  ) THEN
    ALTER TABLE engrams
      ADD CONSTRAINT engrams_visibility_scope_check
      CHECK (visibility_scope IN ('private', 'project'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'engrams_source_session_quality_score_check'
  ) THEN
    ALTER TABLE engrams
      ADD CONSTRAINT engrams_source_session_quality_score_check
      CHECK (
        source_session_quality_score >= 0.0
        AND source_session_quality_score <= 1.0
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS engrams_project_created_idx
  ON engrams (project_id, created_at DESC);

CREATE INDEX IF NOT EXISTS engrams_created_idx
  ON engrams (created_at DESC);

CREATE INDEX IF NOT EXISTS engrams_tags_gin_idx
  ON engrams USING GIN (tags);

CREATE INDEX IF NOT EXISTS engrams_keywords_gin_idx
  ON engrams USING GIN (keywords);

CREATE INDEX IF NOT EXISTS engrams_owner_idx
  ON engrams (owner_user_id);

CREATE INDEX IF NOT EXISTS engrams_visibility_idx
  ON engrams (visibility_scope);

CREATE INDEX IF NOT EXISTS engrams_active_project_created_idx
  ON engrams (project_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS engrams_deleted_at_idx
  ON engrams (deleted_at);

CREATE INDEX IF NOT EXISTS engrams_access_last_accessed_idx
  ON engrams (access_count DESC, last_accessed_at DESC);

CREATE INDEX IF NOT EXISTS engrams_freshness_idx
  ON engrams (freshness_score DESC, freshness_last_computed_at DESC);

CREATE INDEX IF NOT EXISTS engrams_source_session_quality_idx
  ON engrams (source_session_quality_score DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS engrams_embed_hnsw_idx
  ON engrams USING hnsw (embed vector_cosine_ops);

CREATE TABLE IF NOT EXISTS sources (
  source_id UUID PRIMARY KEY,
  engram_id UUID NOT NULL REFERENCES engrams(engram_id) ON DELETE CASCADE,
  captured_at TIMESTAMPTZ NOT NULL,
  url TEXT NOT NULL,
  title TEXT,
  snippet TEXT,
  content_text TEXT,
  content_hash TEXT
);

CREATE INDEX IF NOT EXISTS sources_engram_idx ON sources (engram_id);
CREATE INDEX IF NOT EXISTS sources_url_hash_idx ON sources (url, content_hash);

CREATE TABLE IF NOT EXISTS artifacts (
  artifact_id UUID PRIMARY KEY,
  engram_id UUID NOT NULL REFERENCES engrams(engram_id) ON DELETE CASCADE,
  artifact_type TEXT NOT NULL,
  storage_uri TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS artifacts_engram_idx ON artifacts (engram_id);

CREATE TABLE IF NOT EXISTS users (
  user_id UUID PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'analyst', 'viewer')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  default_project_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS users_role_idx ON users (role);
CREATE INDEX IF NOT EXISTS users_active_idx ON users (is_active);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS default_project_id TEXT;

-- Fresh setup seed user for local development.
-- username: admin
-- password: admin123
INSERT INTO users (user_id, username, password_hash, role, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000001'::UUID,
  'admin',
  'pbkdf2_sha256$390000$00112233445566778899aabbccddeeff$45c0bdc16f1609a69d14a4e8d89974fd24556c45af75ee01c34bdb9de1c1832a',
  'admin',
  TRUE
)
ON CONFLICT (username) DO NOTHING;

CREATE TABLE IF NOT EXISTS projects (
  project_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  owner_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(project_id)) > 0)
);

CREATE INDEX IF NOT EXISTS projects_owner_created_idx
  ON projects (owner_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS projects_archived_idx
  ON projects (is_archived);

CREATE TABLE IF NOT EXISTS project_members (
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  added_by_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ,
  revoked_by_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  PRIMARY KEY (project_id, user_id)
);

CREATE INDEX IF NOT EXISTS project_members_active_project_idx
  ON project_members (project_id, role, created_at DESC)
  WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS project_members_active_user_idx
  ON project_members (user_id, project_id, created_at DESC)
  WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS project_members_revoked_project_idx
  ON project_members (project_id, revoked_at DESC)
  WHERE revoked_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS project_audit_events (
  event_id UUID PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  target_engram_id UUID REFERENCES engrams(engram_id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS project_audit_events_project_created_idx
  ON project_audit_events (project_id, created_at DESC);

CREATE INDEX IF NOT EXISTS project_audit_events_type_created_idx
  ON project_audit_events (event_type, created_at DESC);

CREATE TABLE IF NOT EXISTS engram_links (
  link_id UUID PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  source_engram_id UUID NOT NULL REFERENCES engrams(engram_id) ON DELETE CASCADE,
  target_engram_id UUID NOT NULL REFERENCES engrams(engram_id) ON DELETE CASCADE,
  relation_type TEXT NOT NULL CHECK (relation_type IN ('supports', 'depends_on', 'contradicts', 'related_to', 'derived_from')),
  weight DOUBLE PRECISION NOT NULL DEFAULT 0.5 CHECK (weight >= 0.0 AND weight <= 1.0),
  temporal_weight DOUBLE PRECISION NOT NULL DEFAULT 0.5 CHECK (temporal_weight >= 0.0 AND temporal_weight <= 1.0),
  confidence DOUBLE PRECISION NOT NULL DEFAULT 0.5 CHECK (confidence >= 0.0 AND confidence <= 1.0),
  origin TEXT NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual', 'suggested', 'inferred', 'system')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suggested', 'archived', 'rejected')),
  evidence_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  last_reinforced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (source_engram_id <> target_engram_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS engram_links_source_target_relation_active_uidx
  ON engram_links (source_engram_id, target_engram_id, relation_type)
  WHERE status IN ('active', 'suggested');

CREATE INDEX IF NOT EXISTS engram_links_project_status_relation_created_idx
  ON engram_links (project_id, status, relation_type, created_at DESC);

CREATE INDEX IF NOT EXISTS engram_links_source_status_weight_idx
  ON engram_links (source_engram_id, status, weight DESC, confidence DESC);

CREATE INDEX IF NOT EXISTS engram_links_target_status_weight_idx
  ON engram_links (target_engram_id, status, weight DESC, confidence DESC);

CREATE INDEX IF NOT EXISTS engram_links_status_reinforced_idx
  ON engram_links (status, last_reinforced_at DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS engram_link_events (
  event_id UUID PRIMARY KEY,
  link_id UUID NOT NULL REFERENCES engram_links(link_id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS engram_link_events_link_created_idx
  ON engram_link_events (link_id, created_at DESC);

CREATE INDEX IF NOT EXISTS engram_link_events_project_created_idx
  ON engram_link_events (project_id, created_at DESC);

CREATE INDEX IF NOT EXISTS engram_link_events_type_created_idx
  ON engram_link_events (event_type, created_at DESC);

INSERT INTO projects (project_id, name, description, owner_user_id, is_archived)
SELECT
  'engram-vault',
  'Engram Vault',
  'Default local workspace project.',
  COALESCE(
    (SELECT user_id FROM users WHERE username = 'admin' LIMIT 1),
    (SELECT user_id FROM users ORDER BY created_at ASC LIMIT 1)
  ),
  FALSE
ON CONFLICT (project_id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'users_default_project_fk'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT users_default_project_fk
      FOREIGN KEY (default_project_id)
      REFERENCES projects(project_id)
      ON DELETE SET NULL;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS mcp_tokens (
  token_id UUID PRIMARY KEY,
  owner_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('read', 'write')),
  allowed_tools TEXT[] NOT NULL DEFAULT '{}',
  allowed_project_ids TEXT[] NOT NULL DEFAULT '{}',
  token_secret_hash TEXT NOT NULL,
  token_secret_hint TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS mcp_tokens_owner_created_idx
  ON mcp_tokens (owner_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS mcp_tokens_expires_idx
  ON mcp_tokens (expires_at);

CREATE INDEX IF NOT EXISTS mcp_tokens_active_idx
  ON mcp_tokens (owner_user_id, expires_at)
  WHERE revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS rate_limit_state (
  namespace TEXT NOT NULL,
  rate_key TEXT NOT NULL,
  event_count INTEGER NOT NULL DEFAULT 0 CHECK (event_count >= 0),
  window_started_at TIMESTAMPTZ NOT NULL,
  blocked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (namespace, rate_key)
);

CREATE INDEX IF NOT EXISTS rate_limit_state_namespace_updated_idx
  ON rate_limit_state (namespace, updated_at DESC);

CREATE INDEX IF NOT EXISTS rate_limit_state_namespace_blocked_idx
  ON rate_limit_state (namespace, blocked_until DESC);

CREATE TABLE IF NOT EXISTS oauth_clients (
  client_id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  redirect_uris TEXT[] NOT NULL,
  grant_types TEXT[] NOT NULL DEFAULT ARRAY['authorization_code'],
  response_types TEXT[] NOT NULL DEFAULT ARRAY['code'],
  token_endpoint_auth_method TEXT NOT NULL DEFAULT 'none'
    CHECK (token_endpoint_auth_method IN ('none', 'client_secret_post')),
  client_secret_hash TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS oauth_clients_created_idx
  ON oauth_clients (created_at DESC);

CREATE TABLE IF NOT EXISTS oauth_authorization_codes (
  code_id UUID PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  redirect_uri TEXT NOT NULL,
  code_challenge TEXT NOT NULL,
  code_challenge_method TEXT NOT NULL DEFAULT 'S256'
    CHECK (code_challenge_method = 'S256'),
  requested_scope TEXT NOT NULL DEFAULT '',
  resource TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'oauth_authorization_codes_code_challenge_method_check'
  ) THEN
    ALTER TABLE oauth_authorization_codes
      DROP CONSTRAINT oauth_authorization_codes_code_challenge_method_check;
  END IF;
END $$;

DELETE FROM oauth_authorization_codes
WHERE code_challenge_method <> 'S256';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'oauth_authorization_codes_code_challenge_method_check'
  ) THEN
    ALTER TABLE oauth_authorization_codes
      ADD CONSTRAINT oauth_authorization_codes_code_challenge_method_check
      CHECK (code_challenge_method = 'S256');
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS oauth_authorization_codes_client_expires_idx
  ON oauth_authorization_codes (client_id, expires_at DESC);

CREATE INDEX IF NOT EXISTS oauth_authorization_codes_user_created_idx
  ON oauth_authorization_codes (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS chat_sessions (
  session_id UUID PRIMARY KEY,
  owner_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  project_id TEXT NOT NULL,
  title TEXT NOT NULL,
  provider TEXT NOT NULL,
  model_id TEXT NOT NULL,
  system_prompt TEXT NOT NULL DEFAULT '',
  visibility_scope TEXT NOT NULL DEFAULT 'private' CHECK (visibility_scope IN ('private', 'project')),
  autosave_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  autosave_strategy TEXT NOT NULL DEFAULT 'off',
  autosave_interval_minutes INTEGER NOT NULL DEFAULT 30,
  autosave_min_messages INTEGER NOT NULL DEFAULT 6,
  retention_days INTEGER NOT NULL DEFAULT 30,
  retention_max_snapshots INTEGER NOT NULL DEFAULT 60,
  deleted_at TIMESTAMPTZ,
  deleted_by_user_id UUID,
  delete_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE chat_sessions
  ADD COLUMN IF NOT EXISTS autosave_strategy TEXT NOT NULL DEFAULT 'off',
  ADD COLUMN IF NOT EXISTS autosave_interval_minutes INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS autosave_min_messages INTEGER NOT NULL DEFAULT 6,
  ADD COLUMN IF NOT EXISTS retention_days INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS retention_max_snapshots INTEGER NOT NULL DEFAULT 60,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deleted_by_user_id UUID,
  ADD COLUMN IF NOT EXISTS delete_reason TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_sessions_autosave_strategy_check'
  ) THEN
    ALTER TABLE chat_sessions
      ADD CONSTRAINT chat_sessions_autosave_strategy_check
      CHECK (autosave_strategy IN ('off', 'interval', 'message_count'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_sessions_autosave_interval_minutes_check'
  ) THEN
    ALTER TABLE chat_sessions
      ADD CONSTRAINT chat_sessions_autosave_interval_minutes_check
      CHECK (autosave_interval_minutes >= 1);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_sessions_autosave_min_messages_check'
  ) THEN
    ALTER TABLE chat_sessions
      ADD CONSTRAINT chat_sessions_autosave_min_messages_check
      CHECK (autosave_min_messages >= 1);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_sessions_retention_days_check'
  ) THEN
    ALTER TABLE chat_sessions
      ADD CONSTRAINT chat_sessions_retention_days_check
      CHECK (retention_days >= 1);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_sessions_retention_max_snapshots_check'
  ) THEN
    ALTER TABLE chat_sessions
      ADD CONSTRAINT chat_sessions_retention_max_snapshots_check
      CHECK (retention_max_snapshots >= 1);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS chat_sessions_owner_created_idx
  ON chat_sessions (owner_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS chat_sessions_project_created_idx
  ON chat_sessions (project_id, created_at DESC);

CREATE INDEX IF NOT EXISTS chat_sessions_visibility_idx
  ON chat_sessions (visibility_scope);

CREATE INDEX IF NOT EXISTS chat_sessions_active_project_created_idx
  ON chat_sessions (project_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS chat_sessions_deleted_at_idx
  ON chat_sessions (deleted_at);

CREATE TABLE IF NOT EXISTS chat_messages (
  message_id UUID PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES chat_sessions(session_id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('system', 'user', 'assistant', 'tool')),
  content_text TEXT NOT NULL,
  provider TEXT,
  model_id TEXT,
  token_usage_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  used_engram_ids UUID[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_messages_session_created_idx
  ON chat_messages (session_id, created_at ASC);

CREATE TABLE IF NOT EXISTS engram_access_events (
  event_id UUID PRIMARY KEY,
  engram_id UUID NOT NULL REFERENCES engrams(engram_id) ON DELETE CASCADE,
  session_id UUID REFERENCES chat_sessions(session_id) ON DELETE SET NULL,
  access_source TEXT NOT NULL,
  accessed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS engram_access_events_engram_accessed_idx
  ON engram_access_events (engram_id, accessed_at DESC);

CREATE INDEX IF NOT EXISTS engram_access_events_session_accessed_idx
  ON engram_access_events (session_id, accessed_at DESC);

CREATE INDEX IF NOT EXISTS engram_access_events_source_accessed_idx
  ON engram_access_events (access_source, accessed_at DESC);

CREATE TABLE IF NOT EXISTS engram_feedback (
  feedback_id UUID PRIMARY KEY,
  engram_id UUID NOT NULL REFERENCES engrams(engram_id) ON DELETE CASCADE,
  session_id UUID REFERENCES chat_sessions(session_id) ON DELETE SET NULL,
  actor_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  feedback_type TEXT NOT NULL CHECK (feedback_type IN ('useful', 'contradiction')),
  integration_depth TEXT CHECK (
    integration_depth IS NULL OR integration_depth IN ('mentioned', 'elaborated', 'contradicted', 'ignored')
  ),
  relevance_score INTEGER CHECK (relevance_score >= 1 AND relevance_score <= 5),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE engram_feedback
  ADD COLUMN IF NOT EXISTS session_id UUID,
  ADD COLUMN IF NOT EXISTS integration_depth TEXT,
  ADD COLUMN IF NOT EXISTS relevance_score INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'engram_feedback_session_id_fkey'
  ) THEN
    ALTER TABLE engram_feedback
      ADD CONSTRAINT engram_feedback_session_id_fkey
      FOREIGN KEY (session_id) REFERENCES chat_sessions(session_id) ON DELETE SET NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'engram_feedback_integration_depth_check'
  ) THEN
    ALTER TABLE engram_feedback
      ADD CONSTRAINT engram_feedback_integration_depth_check
      CHECK (
        integration_depth IS NULL OR integration_depth IN ('mentioned', 'elaborated', 'contradicted', 'ignored')
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'engram_feedback_relevance_score_check'
  ) THEN
    ALTER TABLE engram_feedback
      ADD CONSTRAINT engram_feedback_relevance_score_check
      CHECK (relevance_score IS NULL OR (relevance_score >= 1 AND relevance_score <= 5));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS engram_feedback_engram_created_idx
  ON engram_feedback (engram_id, created_at DESC);

CREATE INDEX IF NOT EXISTS engram_feedback_session_created_idx
  ON engram_feedback (session_id, created_at DESC);

CREATE INDEX IF NOT EXISTS engram_feedback_actor_created_idx
  ON engram_feedback (actor_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS engram_feedback_type_created_idx
  ON engram_feedback (feedback_type, created_at DESC);

CREATE INDEX IF NOT EXISTS engram_feedback_integration_depth_created_idx
  ON engram_feedback (integration_depth, created_at DESC);

CREATE TABLE IF NOT EXISTS engram_consolidation_suggestions (
  suggestion_id UUID PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  source_engram_ids UUID[] NOT NULL,
  consolidation_type TEXT NOT NULL CHECK (
    consolidation_type IN ('exact_duplicate', 'theme_duplicate', 'superseded', 'complementary')
  ),
  reason TEXT NOT NULL,
  consolidation_hash TEXT NOT NULL,
  confidence_score DOUBLE PRECISION NOT NULL DEFAULT 0.0 CHECK (
    confidence_score >= 0.0 AND confidence_score <= 1.0
  ),
  status TEXT NOT NULL DEFAULT 'suggested' CHECK (
    status IN ('suggested', 'merged', 'rejected')
  ),
  suggested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  actioned_at TIMESTAMPTZ,
  action_taken_by UUID REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS engram_consolidation_suggestions_hash_uidx
  ON engram_consolidation_suggestions (consolidation_hash);

CREATE INDEX IF NOT EXISTS engram_consolidation_suggestions_project_status_idx
  ON engram_consolidation_suggestions (project_id, status, suggested_at DESC);

CREATE INDEX IF NOT EXISTS engram_consolidation_suggestions_source_gin_idx
  ON engram_consolidation_suggestions USING GIN (source_engram_ids);

CREATE TABLE IF NOT EXISTS engram_contradiction_alerts (
  alert_id UUID PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  source_engram_id UUID NOT NULL REFERENCES engrams(engram_id) ON DELETE CASCADE,
  target_engram_id UUID NOT NULL REFERENCES engrams(engram_id) ON DELETE CASCADE,
  contradiction_link_ids UUID[] NOT NULL DEFAULT '{}',
  reason TEXT NOT NULL,
  alert_hash TEXT NOT NULL,
  confidence_score DOUBLE PRECISION NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 1),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS engram_contradiction_alerts_hash_uidx
  ON engram_contradiction_alerts (alert_hash);

CREATE INDEX IF NOT EXISTS engram_contradiction_alerts_project_status_detected_idx
  ON engram_contradiction_alerts (project_id, status, detected_at DESC);

CREATE INDEX IF NOT EXISTS engram_contradiction_alerts_source_target_idx
  ON engram_contradiction_alerts (source_engram_id, target_engram_id, status);

CREATE INDEX IF NOT EXISTS engram_contradiction_alerts_link_ids_gin_idx
  ON engram_contradiction_alerts USING GIN (contradiction_link_ids);

CREATE TABLE IF NOT EXISTS memory_curation_suggestions (
  suggestion_id UUID PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  session_id UUID REFERENCES chat_sessions(session_id) ON DELETE SET NULL,
  suggestion_type TEXT NOT NULL CHECK (
    suggestion_type IN ('auto_save', 'consolidate', 'contradiction', 'link')
  ),
  reason TEXT NOT NULL,
  recommendation TEXT NOT NULL DEFAULT '',
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  confidence_score DOUBLE PRECISION NOT NULL DEFAULT 0.0 CHECK (
    confidence_score >= 0.0 AND confidence_score <= 1.0
  ),
  status TEXT NOT NULL DEFAULT 'suggested' CHECK (
    status IN ('suggested', 'accepted', 'rejected', 'applied')
  ),
  suggested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actioned_at TIMESTAMPTZ,
  action_taken_by UUID REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS memory_curation_suggestions_project_status_idx
  ON memory_curation_suggestions (project_id, status, suggested_at DESC);

CREATE INDEX IF NOT EXISTS memory_curation_suggestions_session_type_idx
  ON memory_curation_suggestions (session_id, suggestion_type, suggested_at DESC);

CREATE TABLE IF NOT EXISTS session_pinned_engrams (
  session_id UUID NOT NULL REFERENCES chat_sessions(session_id) ON DELETE CASCADE,
  engram_id UUID NOT NULL REFERENCES engrams(engram_id) ON DELETE CASCADE,
  pinned_by_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, engram_id)
);

CREATE INDEX IF NOT EXISTS session_pinned_engrams_by_user_idx
  ON session_pinned_engrams (pinned_by_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS engram_collections (
  collection_id UUID PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  owner_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  deleted_by_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  delete_reason TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS engram_collections_project_name_active_uidx
  ON engram_collections (project_id, name)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS engram_collections_owner_created_idx
  ON engram_collections (owner_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS engram_collections_project_created_idx
  ON engram_collections (project_id, created_at DESC);

CREATE TABLE IF NOT EXISTS engram_collection_items (
  collection_id UUID NOT NULL REFERENCES engram_collections(collection_id) ON DELETE CASCADE,
  engram_id UUID NOT NULL REFERENCES engrams(engram_id) ON DELETE CASCADE,
  added_by_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (collection_id, engram_id)
);

CREATE INDEX IF NOT EXISTS engram_collection_items_engram_idx
  ON engram_collection_items (engram_id, created_at DESC);

CREATE TABLE IF NOT EXISTS documents (
  document_id UUID PRIMARY KEY,
  owner_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  project_id TEXT NOT NULL,
  title TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('text', 'file')),
  source_name TEXT,
  mime_type TEXT,
  visibility_scope TEXT NOT NULL DEFAULT 'private' CHECK (visibility_scope IN ('private', 'project')),
  content_text TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  chunk_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS documents_owner_project_created_idx
  ON documents (owner_user_id, project_id, created_at DESC);

CREATE INDEX IF NOT EXISTS documents_project_created_idx
  ON documents (project_id, created_at DESC);

CREATE INDEX IF NOT EXISTS documents_visibility_idx
  ON documents (visibility_scope);

CREATE INDEX IF NOT EXISTS documents_content_hash_idx
  ON documents (content_hash);

CREATE TABLE IF NOT EXISTS session_pinned_documents (
  session_id UUID NOT NULL REFERENCES chat_sessions(session_id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES documents(document_id) ON DELETE CASCADE,
  pinned_by_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, document_id)
);

CREATE INDEX IF NOT EXISTS session_pinned_documents_by_user_idx
  ON session_pinned_documents (pinned_by_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS document_chunks (
  chunk_id UUID PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES documents(document_id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  chunk_text TEXT NOT NULL,
  snippet TEXT NOT NULL,
  char_start INTEGER NOT NULL,
  char_end INTEGER NOT NULL,
  token_estimate INTEGER NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  embedding_model TEXT NOT NULL DEFAULT 'local-deterministic-v1',
  embed VECTOR(256),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (document_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS document_chunks_document_idx
  ON document_chunks (document_id, chunk_index);

CREATE INDEX IF NOT EXISTS document_chunks_embed_hnsw_idx
  ON document_chunks USING hnsw (embed vector_cosine_ops);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'engrams_owner_user_fk'
  ) THEN
    ALTER TABLE engrams
      ADD CONSTRAINT engrams_owner_user_fk
      FOREIGN KEY (owner_user_id)
      REFERENCES users(user_id)
      ON DELETE SET NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'engrams_source_session_fk'
  ) THEN
    ALTER TABLE engrams
      ADD CONSTRAINT engrams_source_session_fk
      FOREIGN KEY (source_session_id)
      REFERENCES chat_sessions(session_id)
      ON DELETE SET NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'engrams_deleted_by_user_fk'
  ) THEN
    ALTER TABLE engrams
      ADD CONSTRAINT engrams_deleted_by_user_fk
      FOREIGN KEY (deleted_by_user_id)
      REFERENCES users(user_id)
      ON DELETE SET NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'engrams_updated_by_user_fk'
  ) THEN
    ALTER TABLE engrams
      ADD CONSTRAINT engrams_updated_by_user_fk
      FOREIGN KEY (updated_by_user_id)
      REFERENCES users(user_id)
      ON DELETE SET NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_sessions_deleted_by_user_fk'
  ) THEN
    ALTER TABLE chat_sessions
      ADD CONSTRAINT chat_sessions_deleted_by_user_fk
      FOREIGN KEY (deleted_by_user_id)
      REFERENCES users(user_id)
      ON DELETE SET NULL;
  END IF;
END $$;

WITH discovered_projects AS (
  SELECT DISTINCT project_id
  FROM (
    SELECT project_id FROM engrams WHERE project_id IS NOT NULL AND length(trim(project_id)) > 0
    UNION
    SELECT project_id FROM chat_sessions WHERE project_id IS NOT NULL AND length(trim(project_id)) > 0
    UNION
    SELECT project_id FROM documents WHERE project_id IS NOT NULL AND length(trim(project_id)) > 0
  ) AS raw_ids
)
INSERT INTO projects (project_id, name, description, owner_user_id, is_archived)
SELECT
  discovered.project_id,
  discovered.project_id,
  'Backfilled project from existing memory records.',
  COALESCE(
    (
      SELECT e.owner_user_id
      FROM engrams e
      WHERE e.project_id = discovered.project_id
        AND e.owner_user_id IS NOT NULL
      ORDER BY e.created_at ASC
      LIMIT 1
    ),
    (
      SELECT s.owner_user_id
      FROM chat_sessions s
      WHERE s.project_id = discovered.project_id
      ORDER BY s.created_at ASC
      LIMIT 1
    ),
    (
      SELECT d.owner_user_id
      FROM documents d
      WHERE d.project_id = discovered.project_id
      ORDER BY d.created_at ASC
      LIMIT 1
    ),
    (SELECT user_id FROM users ORDER BY created_at ASC LIMIT 1)
  ),
  FALSE
FROM discovered_projects discovered
ON CONFLICT (project_id) DO NOTHING;

UPDATE users u
SET default_project_id = COALESCE(
  (
    SELECT p.project_id
    FROM projects p
    WHERE p.owner_user_id = u.user_id
      AND p.is_archived = FALSE
    ORDER BY p.created_at ASC
    LIMIT 1
  ),
  (
    SELECT p.project_id
    FROM projects p
    WHERE p.is_archived = FALSE
    ORDER BY p.created_at ASC
    LIMIT 1
  ),
  u.default_project_id
)
WHERE u.default_project_id IS NULL;

INSERT INTO project_members (
  project_id,
  user_id,
  role,
  added_by_user_id,
  created_at,
  updated_at,
  revoked_at,
  revoked_by_user_id
)
SELECT
  p.project_id,
  p.owner_user_id,
  'owner',
  p.owner_user_id,
  p.created_at,
  p.updated_at,
  NULL,
  NULL
FROM projects p
WHERE p.owner_user_id IS NOT NULL
ON CONFLICT (project_id, user_id) DO UPDATE
SET
  role = EXCLUDED.role,
  revoked_at = NULL,
  revoked_by_user_id = NULL,
  updated_at = GREATEST(project_members.updated_at, EXCLUDED.updated_at);

-- Single-use invitations create a new account and project membership atomically.
CREATE TABLE IF NOT EXISTS invitations (
  invitation_id UUID PRIMARY KEY,
  username TEXT NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(project_id),
  project_role TEXT NOT NULL CHECK (project_role IN ('viewer', 'editor')),
  inviter_id UUID NOT NULL REFERENCES users(user_id),
  secret_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  accepted_user_id UUID REFERENCES users(user_id),
  CHECK (expires_at > created_at),
  CHECK (NOT (revoked_at IS NOT NULL AND accepted_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS invitations_created_idx ON invitations(created_at DESC, invitation_id);
CREATE INDEX IF NOT EXISTS invitations_project_idx ON invitations(project_id);
CREATE INDEX IF NOT EXISTS invitations_inviter_idx ON invitations(inviter_id);

CREATE INDEX IF NOT EXISTS users_created_id_idx ON users(created_at, user_id);
