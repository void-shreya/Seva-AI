import { randomUUID } from 'crypto';

export function createInMemoryDb() {
  const users = [];
  const profiles = [];
  const schemes = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'mp-post-matric-scholarship-obc',
      name: 'Post Matric Scholarship Scheme for OBC Students – Madhya Pradesh',
      level: 'state',
      state_applicability: 'Madhya Pradesh',
      category: 'Education & Scholarships',
      description: 'Financial assistance for OBC students domiciled in Madhya Pradesh.',
      target_beneficiaries: 'OBC students in MP',
      benefits_summary: 'Fee reimbursement and maintenance allowance',
      official_url: 'https://scholarshipportal.mp.gov.in/',
      source_portal: 'MP Scholarship Portal 2.0',
      is_verified_source: true,
      last_retrieved_at: new Date().toISOString(),
      scheme_criteria: [],
    },
  ];
  const sessions = [];
  const plans = [];
  const steps = [];
  const toolLogs = [];
  const documents = [];
  const reports = [];
  const approvals = [];

  return {
    _stores: { users, profiles, schemes, sessions, plans, steps, toolLogs, documents, reports, approvals },

    async findUserByEmail(email) {
      return users.find((u) => u.email === email.toLowerCase()) || null;
    },

    async findUserById(userId) {
      const user = users.find((u) => u.id === userId);
      if (!user) return null;
      const { password_hash, ...safe } = user;
      return safe;
    },

    async createUser({ fullName, email, passwordHash, preferredLanguage = 'en' }) {
      const normalized = email.toLowerCase();
      if (users.some((u) => u.email === normalized)) {
        const err = new Error('An account with this email already exists.');
        err.statusCode = 409;
        err.code = 'DUPLICATE_EMAIL';
        throw err;
      }
      const now = new Date().toISOString();
      const user = {
        id: randomUUID(),
        full_name: fullName,
        email: normalized,
        password_hash: passwordHash,
        role: 'citizen',
        preferred_language: preferredLanguage,
        is_active: true,
        last_login_at: null,
        created_at: now,
        updated_at: now,
      };
      users.push(user);
      profiles.push({
        id: randomUUID(),
        user_id: user.id,
        state: null,
        district: null,
        age: null,
        gender: null,
        education_level: null,
        employment_category: null,
        annual_family_income: null,
        social_category: null,
        is_student: false,
        is_farmer: false,
        is_bpl: false,
        has_disability: false,
        family_size: null,
        additional_attributes: {},
        created_at: now,
        updated_at: now,
      });
      const { password_hash, ...safe } = user;
      return safe;
    },

    async updateLastLogin(userId) {
      const user = users.find((u) => u.id === userId);
      if (user) user.last_login_at = new Date().toISOString();
    },

    async getUserProfile(userId) {
      const user = await this.findUserById(userId);
      if (!user) return null;
      const profile = profiles.find((p) => p.user_id === userId) || null;
      return { user, profile };
    },

    async updateUserProfile(userId, updates) {
      const user = users.find((u) => u.id === userId);
      if (!user) return null;
      if (updates.fullName !== undefined) user.full_name = updates.fullName;
      if (updates.preferredLanguage !== undefined) user.preferred_language = updates.preferredLanguage;

      let profile = profiles.find((p) => p.user_id === userId);
      if (!profile) {
        profile = { id: randomUUID(), user_id: userId, additional_attributes: {} };
        profiles.push(profile);
      }

      const map = {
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

      for (const [k, col] of Object.entries(map)) {
        if (updates[k] !== undefined) profile[col] = updates[k];
      }
      profile.updated_at = new Date().toISOString();

      return this.getUserProfile(userId);
    },

    async listSchemes({ q, state, category, level } = {}) {
      return schemes.filter((s) => {
        if (category && !s.category.toLowerCase().includes(category.toLowerCase())) return false;
        if (level && s.level !== level) return false;
        if (state && state !== 'All India' && s.state_applicability !== 'All India' && !s.state_applicability.toLowerCase().includes(state.toLowerCase())) return false;
        if (q && !`${s.name} ${s.description}`.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      });
    },

    async getSchemeById(id) {
      return schemes.find((s) => s.id === id) || null;
    },

    async createAgentSession(userId, { title, goal, language = 'en', profileSnapshot = {} }) {
      const now = new Date().toISOString();
      const s = {
        id: randomUUID(),
        user_id: userId,
        title,
        goal,
        language,
        status: 'pending',
        profile_snapshot: profileSnapshot,
        conversation_history: [{ role: 'user', content: goal, timestamp: now }],
        discovered_schemes: [],
        eligibility_results: [],
        document_results: {},
        retry_count: 0,
        created_at: now,
        updated_at: now,
      };
      sessions.push(s);
      return s;
    },

    async listAgentSessions(userId) {
      return sessions.filter((s) => s.user_id === userId);
    },

    async getAgentSession(userId, sessionId) {
      const session = sessions.find((s) => s.id === sessionId && s.user_id === userId);
      if (!session) return null;
      const plan = plans.find((p) => p.session_id === sessionId && p.user_id === userId) || null;
      return { session, plan };
    },

    async updateAgentSession(userId, sessionId, updates) {
      const idx = sessions.findIndex((s) => s.id === sessionId && s.user_id === userId);
      if (idx === -1) return null;
      sessions[idx] = { ...sessions[idx], ...updates, updated_at: new Date().toISOString() };
      return sessions[idx];
    },

    async upsertAgentPlan(userId, sessionId, { summary, steps, isApproved = false, editedByUser = false }) {
      const idx = plans.findIndex((p) => p.session_id === sessionId && p.user_id === userId);
      const record = {
        id: idx >= 0 ? plans[idx].id : randomUUID(),
        session_id: sessionId,
        user_id: userId,
        summary,
        steps,
        is_approved: isApproved,
        edited_by_user: editedByUser,
        updated_at: new Date().toISOString(),
      };
      if (idx >= 0) plans[idx] = record;
      else plans.push(record);
      return record;
    },

    async createExecutionEvents(userId, sessionId, events = []) {
      const created = events.map((ev, i) => {
        const row = {
          id: randomUUID(),
          session_id: sessionId,
          user_id: userId,
          step_index: ev.step_index ?? i,
          event_type: ev.event_type || 'step_update',
          agent_name: ev.agent_name || 'Coordinator Agent',
          step_name: ev.step_name || 'Step',
          status: ev.status || 'completed',
          input_summary: ev.input_summary || null,
          observation: ev.observation || null,
          error_details: ev.error_details || null,
          retry_count: ev.retry_count || 0,
          duration_ms: ev.duration_ms ?? null,
          metadata: { ...(ev.metadata || {}), tool_name: ev.tool_name || null },
          executed_at: ev.timestamp || new Date().toISOString(),
        };
        steps.push(row);
        if (ev.tool_name) {
          toolLogs.push({ id: randomUUID(), session_id: sessionId, tool_name: ev.tool_name });
        }
        return row;
      });
      return created;
    },

    async getSessionEvents(userId, sessionId) {
      return steps
        .filter((s) => s.session_id === sessionId && s.user_id === userId)
        .map((s) => ({ ...s, tool_name: s.metadata?.tool_name || null }));
    },

    async uploadDocumentFile() {
      return true;
    },

    async createDocumentRecord(userId, payload) {
      const doc = {
        id: randomUUID(),
        user_id: userId,
        ...payload,
        created_at: new Date().toISOString(),
      };
      documents.push(doc);
      return doc;
    },

    async listDocuments(userId) {
      return documents.filter((d) => d.user_id === userId);
    },

    async getDocumentById(userId, documentId) {
      const doc = documents.find((d) => d.id === documentId && d.user_id === userId);
      return doc ? { ...doc, signed_url: `https://signed.example.local/${doc.storage_path}` } : null;
    },

    async deleteDocument(userId, documentId) {
      const idx = documents.findIndex((d) => d.id === documentId && d.user_id === userId);
      if (idx === -1) return null;
      return documents.splice(idx, 1)[0];
    },

    async createReport(userId, sessionId, payload) {
      const rep = {
        id: randomUUID(),
        user_id: userId,
        session_id: sessionId,
        ...payload,
        created_at: new Date().toISOString(),
      };
      reports.push(rep);
      return rep;
    },

    async listReports(userId) {
      return reports.filter((r) => r.user_id === userId);
    },

    async getReportById(userId, reportId) {
      return reports.find((r) => r.id === reportId && r.user_id === userId) || null;
    },

    async createApproval(userId, sessionId, payload) {
      const app = {
        id: randomUUID(),
        user_id: userId,
        session_id: sessionId,
        ...payload,
        created_at: new Date().toISOString(),
      };
      approvals.push(app);
      return app;
    },

    async listApprovals(userId) {
      return approvals.filter((a) => a.user_id === userId);
    },

    async decideApproval(userId, approvalId, status, decisionNote = null) {
      const idx = approvals.findIndex((a) => a.id === approvalId && a.user_id === userId);
      if (idx === -1) return null;
      approvals[idx] = {
        ...approvals[idx],
        status,
        decision_note: decisionNote,
        decided_at: new Date().toISOString(),
      };
      return approvals[idx];
    },
  };
}
