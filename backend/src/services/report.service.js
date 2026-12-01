export function createReportService(db) {
  return {
    async saveFromAgentReport(userId, sessionId, agentReport) {
      if (!agentReport) return null;
      return db.createReport(userId, sessionId, {
        title: agentReport.title,
        summary: agentReport.summary,
        discovered_schemes: agentReport.discovered_schemes || [],
        eligibility_assessments: agentReport.eligibility_assessments || [],
        document_checklist: agentReport.document_checklist || [],
        missing_information: agentReport.missing_information || [],
        official_links: agentReport.official_links || [],
        source_citations: agentReport.source_citations || [],
        next_steps: agentReport.next_steps || [],
        disclaimer: agentReport.disclaimer,
      });
    },
  };
}
