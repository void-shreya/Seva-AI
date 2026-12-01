import { getSupabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/apiResponse.js';
import logger from '../utils/logger.js';

function handleDbError(error, fallbackMessage = 'Database operation failed') {
  if (!error) return;
  if (error.code === 'PGRST205' || error.code === '42P01') {
    throw new AppError(
      'The application database schema is not installed or is not refreshed. Run database/schema.sql in the Supabase SQL Editor, then reload the schema cache.',
      503,
      'DATABASE_SCHEMA_NOT_READY'
    );
  }
  const err = new AppError(error.message || fallbackMessage, 500, 'DATABASE_ERROR');
  err.pgCode = error.code;
  throw err;
}

export const supabaseService = {
  async findUserByEmail(email) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('users')
      .select('id, full_name, email, password_hash, role, preferred_language, is_active, last_login_at, created_at')
      .eq('email', email.toLowerCase())
      .maybeSingle();
    if (error) handleDbError(error, 'Failed to query user');
    return data;
  },

  async findUserById(userId) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('users')
      .select('id, full_name, email, role, preferred_language, is_active, last_login_at, created_at, updated_at')
      .eq('id', userId)
      .maybeSingle();
    if (error) handleDbError(error, 'Failed to fetch user');
    return data;
  },

  async createUser({ fullName, email, passwordHash, preferredLanguage = 'en' }) {
    const sb = getSupabaseAdmin();
    const { data: user, error } = await sb
      .from('users')
      .insert({
        full_name: fullName,
        email: email.toLowerCase(),
        password_hash: passwordHash,
        preferred_language: preferredLanguage,
      })
      .select('id, full_name, email, role, preferred_language, created_at')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError('An account with this email already exists.', 409, 'DUPLICATE_EMAIL');
      }
      handleDbError(error, 'Failed to create user');
    }

    // Create an empty profile row automatically for the new citizen
    const { error: profileErr } = await sb
      .from('user_profiles')
      .insert({ user_id: user.id });

    if (profileErr && profileErr.code !== '23505') {
      // Profile data is optional during sign-up. A missing profile table or
      // transient profile write must not strand a valid account after the
      // users row has already been created.
      logger.warn('User account created but profile initialization failed', {
        userId: user.id,
        code: profileErr.code,
        message: profileErr.message,
      });
    }

    return user;
  },

  async updateLastLogin(userId) {
    const sb = getSupabaseAdmin();
    await sb
      .from('users')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', userId);
  },

  async getUserProfile(userId) {
    const sb = getSupabaseAdmin();
    const user = await this.findUserById(userId);
    if (!user) return null;

    const { data: profile, error } = await sb
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) handleDbError(error, 'Failed to load user profile');
    return { user, profile: profile || null };
  },

  async updateUserProfile(userId, updates) {
    const sb = getSupabaseAdmin();

    const userUpdates = {};
    if (updates.fullName !== undefined) userUpdates.full_name = updates.fullName;
    if (updates.preferredLanguage !== undefined) userUpdates.preferred_language = updates.preferredLanguage;

    if (Object.keys(userUpdates).length > 0) {
      const { error: uErr } = await sb.from('users').update(userUpdates).eq('id', userId);
      if (uErr) handleDbError(uErr, 'Failed to update user account settings');
    }

    const profileUpdates = {};
    const fieldMap = {
      state: 'state',
      district: 'district',
      age: 'age',
      gender: 'gender',
      educationLevel: 'education_level',
      employmentCategory: 'employment_category',
      annualFamilyIncome: 'annual_family_income',
      socialCategory: 'social_category',
      isStudent: 'is_student',
      isFarmer: 'is_farmer',
      isBpl: 'is_bpl',
      hasDisability: 'has_disability',
      familySize: 'family_size',
      additionalAttributes: 'additional_attributes',
    };

    for (const [camelKey, snakeKey] of Object.entries(fieldMap)) {
      if (updates[camelKey] !== undefined) {
        profileUpdates[snakeKey] = updates[camelKey];
      }
    }

    if (Object.keys(profileUpdates).length > 0) {
      const { error: pErr } = await sb
        .from('user_profiles')
        .upsert({ user_id: userId, ...profileUpdates }, { onConflict: 'user_id' });
      if (pErr) handleDbError(pErr, 'Failed to update user profile');
    }

    return this.getUserProfile(userId);
  },

  async listSchemes({ category, state, level, q, limit = 50 } = {}) {
    const sb = getSupabaseAdmin();
    let query = sb
      .from('schemes')
      .select('*, scheme_criteria(*)')
      .order('last_retrieved_at', { ascending: false })
      .limit(limit);

    if (category) {
      query = query.ilike('category', `%${category}%`);
    }
    if (level) {
      query = query.eq('level', level);
    }
    if (state && state !== 'All India') {
      query = query.or(`state_applicability.ilike.%${state}%,state_applicability.eq.All India`);
    }
    if (q) {
      query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%,category.ilike.%${q}%,target_beneficiaries.ilike.%${q}%`);
    }

    const { data, error } = await query;
    if (error) handleDbError(error, 'Failed to load government schemes');
    return data || [];
  },

  async getSchemeById(schemeId) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('schemes')
      .select('*, scheme_criteria(*)')
      .eq('id', schemeId)
      .maybeSingle();
    if (error) handleDbError(error, 'Failed to fetch scheme details');
    return data;
  },

  // ========================================================================
  // AGENT SESSIONS, PLANS, EXECUTION TRACE & TOOL LOGS
  // ========================================================================
  async createAgentSession(userId, { title, goal, language = 'en', profileSnapshot = {} }) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('agent_sessions')
      .insert({
        user_id: userId,
        title,
        goal,
        language,
        status: 'pending',
        profile_snapshot: profileSnapshot,
        conversation_history: [
          {
            role: 'user',
            content: goal,
            timestamp: new Date().toISOString(),
          },
        ],
      })
      .select('*')
      .single();
    if (error) handleDbError(error, 'Failed to create agent session');
    return data;
  },

  async listAgentSessions(userId) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('agent_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) handleDbError(error, 'Failed to list agent sessions');
    return data || [];
  },

  async getAgentSession(userId, sessionId) {
    const sb = getSupabaseAdmin();
    const { data: session, error } = await sb
      .from('agent_sessions')
      .select('*')
      .eq('id', sessionId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) handleDbError(error, 'Failed to fetch agent session');
    if (!session) return null;

    const { data: plan, error: planErr } = await sb
      .from('agent_plans')
      .select('*')
      .eq('session_id', sessionId)
      .eq('user_id', userId)
      .maybeSingle();
    if (planErr) handleDbError(planErr, 'Failed to fetch execution plan');

    return { session, plan: plan || null };
  },

  async updateAgentSession(userId, sessionId, updates) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('agent_sessions')
      .update(updates)
      .eq('id', sessionId)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();
    if (error) handleDbError(error, 'Failed to update agent session');
    return data;
  },

  async upsertAgentPlan(userId, sessionId, { summary, steps, isApproved = false, editedByUser = false }) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('agent_plans')
      .upsert(
        {
          session_id: sessionId,
          user_id: userId,
          summary,
          steps,
          is_approved: isApproved,
          edited_by_user: editedByUser,
        },
        { onConflict: 'session_id' }
      )
      .select('*')
      .single();
    if (error) handleDbError(error, 'Failed to save execution plan');
    return data;
  },

  async createExecutionEvents(userId, sessionId, events = []) {
    if (!events.length) return [];
    const sb = getSupabaseAdmin();
    const stepRows = events.map((ev, idx) => ({
      session_id: sessionId,
      user_id: userId,
      step_index: ev.step_index ?? idx,
      event_type: ev.event_type || 'step_update',
      agent_name: ev.agent_name || 'Coordinator Agent',
      step_name: ev.step_name || 'Workflow Step',
      status: ev.status || 'completed',
      input_summary: ev.input_summary || null,
      observation: ev.observation || null,
      error_details: ev.error_details || null,
      retry_count: ev.retry_count || 0,
      duration_ms: ev.duration_ms ?? null,
      metadata: {
        ...(ev.metadata || {}),
        tool_name: ev.tool_name || null,
      },
      executed_at: ev.timestamp || new Date().toISOString(),
    }));

    const { data: insertedSteps, error } = await sb
      .from('agent_steps')
      .insert(stepRows)
      .select('*');
    if (error) handleDbError(error, 'Failed to persist execution events');

    // Also persist tool_logs for events that invoked a real tool
    const toolRows = [];
    for (let i = 0; i < events.length; i += 1) {
      const ev = events[i];
      if (!ev.tool_name) continue;
      const stepRow = insertedSteps?.[i];
      toolRows.push({
        session_id: sessionId,
        step_id: stepRow?.id || null,
        user_id: userId,
        agent_name: ev.agent_name || 'Specialist Agent',
        tool_name: ev.tool_name,
        input_payload: { summary: ev.input_summary || '' },
        output_payload: { observation: ev.observation || '', metadata: ev.metadata || {} },
        status: ev.status === 'failed' ? 'failed' : 'completed',
        error_message: ev.error_details || null,
        retry_attempt: ev.retry_count || 0,
        duration_ms: ev.duration_ms ?? null,
        executed_at: ev.timestamp || new Date().toISOString(),
      });
    }
    if (toolRows.length > 0) {
      const { error: tErr } = await sb.from('tool_logs').insert(toolRows);
      if (tErr) handleDbError(tErr, 'Failed to persist tool logs');
    }

    return insertedSteps || [];
  },

  async getSessionEvents(userId, sessionId) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('agent_steps')
      .select('*')
      .eq('session_id', sessionId)
      .eq('user_id', userId)
      .order('executed_at', { ascending: true });
    if (error) handleDbError(error, 'Failed to retrieve execution trace');
    return (data || []).map((row) => ({
      ...row,
      tool_name: row.metadata?.tool_name || null,
    }));
  },

  // ========================================================================
  // DOCUMENTS (Private Bucket + Metadata)
  // ========================================================================
  async uploadDocumentFile(storagePath, buffer, mimeType) {
    const sb = getSupabaseAdmin();
    const { error } = await sb.storage
      .from('seva-documents')
      .upload(storagePath, buffer, { contentType: mimeType, upsert: false });
    if (error) handleDbError(error, 'Failed to upload file to private storage');
  },

  async createDocumentRecord(userId, payload) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('documents')
      .insert({ user_id: userId, ...payload })
      .select('*')
      .single();
    if (error) handleDbError(error, 'Failed to save document metadata');
    return data;
  },

  async listDocuments(userId) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('documents')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) handleDbError(error, 'Failed to list user documents');
    return data || [];
  },

  async getDocumentById(userId, documentId) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) handleDbError(error, 'Failed to retrieve document');
    if (!data) return null;

    const { data: signed } = await sb.storage
      .from('seva-documents')
      .createSignedUrl(data.storage_path, 120);

    return { ...data, signed_url: signed?.signedUrl || null };
  },

  async deleteDocument(userId, documentId) {
    const sb = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await sb
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', userId)
      .maybeSingle();
    if (fetchErr) handleDbError(fetchErr, 'Failed to lookup document');
    if (!existing) return null;

    await sb.storage.from('seva-documents').remove([existing.storage_path]);
    const { error: delErr } = await sb
      .from('documents')
      .delete()
      .eq('id', documentId)
      .eq('user_id', userId);
    if (delErr) handleDbError(delErr, 'Failed to delete document');
    return existing;
  },

  // ========================================================================
  // REPORTS
  // ========================================================================
  async createReport(userId, sessionId, reportPayload) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('reports')
      .insert({
        user_id: userId,
        session_id: sessionId,
        ...reportPayload,
      })
      .select('*')
      .single();
    if (error) handleDbError(error, 'Failed to save readiness report');
    return data;
  },

  async listReports(userId) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('reports')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) handleDbError(error, 'Failed to load reports');
    return data || [];
  },

  async getReportById(userId, reportId) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('reports')
      .select('*')
      .eq('id', reportId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) handleDbError(error, 'Failed to retrieve report');
    return data;
  },

  // ========================================================================
  // HUMAN APPROVAL CHECKPOINTS
  // ========================================================================
  async createApproval(userId, sessionId, approvalPayload) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('approvals')
      .insert({
        user_id: userId,
        session_id: sessionId,
        ...approvalPayload,
      })
      .select('*')
      .single();
    if (error) handleDbError(error, 'Failed to create approval checkpoint');
    return data;
  },

  async listApprovals(userId) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('approvals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) handleDbError(error, 'Failed to list approvals');
    return data || [];
  },

  async decideApproval(userId, approvalId, status, decisionNote = null) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('approvals')
      .update({
        status,
        decision_note: decisionNote,
        decided_at: new Date().toISOString(),
      })
      .eq('id', approvalId)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();
    if (error) handleDbError(error, 'Failed to update approval status');
    return data;
  },
};
