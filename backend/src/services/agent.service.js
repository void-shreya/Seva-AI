import axios from 'axios';
import { EventEmitter } from 'events';
import env from '../config/env.js';
import { AppError } from '../utils/apiResponse.js';
import logger from '../utils/logger.js';

export const sessionStreamBus = new EventEmitter();
sessionStreamBus.setMaxListeners(100);

export function emitSessionStreamEvent(sessionId, payload) {
  sessionStreamBus.emit(`session:${sessionId}`, payload);
}

export function createAgentServiceClient(httpClient = axios) {
  return {
    async invokeExecute(payload) {
      try {
        const res = await httpClient.post(
          `${env.agentServiceUrl}/agents/execute`,
          payload,
          {
            headers: {
              'Content-Type': 'application/json',
              'X-Agent-Secret': env.agentServiceSecret,
            },
            timeout: 90000,
          }
        );
        return res.data;
      } catch (err) {
        logger.error('Failed to communicate with Python ADK agent service', {
          message: err.message,
          status: err.response?.status,
        });
        if (err.response?.status === 401) {
          throw new AppError(
            'Internal agent authentication failed. Check AGENT_SERVICE_SECRET.',
            502,
            'AGENT_AUTH_FAILED'
          );
        }
        throw new AppError(
          'The AI agent orchestration service is currently unreachable or timed out. Please verify agent-service is running.',
          503,
          'AGENT_SERVICE_UNAVAILABLE',
          { detail: err.response?.data?.detail || err.message }
        );
      }
    },

    async invokeChat(payload) {
      try {
        const res = await httpClient.post(
          `${env.agentServiceUrl}/agents/chat`,
          payload,
          {
            headers: {
              'Content-Type': 'application/json',
              'X-Agent-Secret': env.agentServiceSecret,
            },
            timeout: 45000,
          }
        );
        return res.data;
      } catch (err) {
        logger.error('Failed to communicate with Python ADK chat endpoint', {
          message: err.message,
          status: err.response?.status,
        });
        throw new AppError(
          'The SEVA AI chat assistant is currently unavailable. Please ensure the agent service is running.',
          503,
          'CHAT_SERVICE_UNAVAILABLE',
          { detail: err.response?.data?.detail || err.message }
        );
      }
    },

    async parsePdfWithAgentTool(fileBuffer, fileName) {
      try {
        const form = new FormData();
        const blob = new Blob([fileBuffer], { type: 'application/pdf' });
        form.append('file', blob, fileName);

        const res = await fetch(`${env.agentServiceUrl}/tools/parse-pdf`, {
          method: 'POST',
          headers: {
            'X-Agent-Secret': env.agentServiceSecret,
          },
          body: form,
        });

        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Agent PDF parser returned ${res.status}: ${text}`);
        }
        return await res.json();
      } catch (err) {
        logger.warn('PDF analysis fallback due to agent service parse error', {
          error: err.message,
        });
        return {
          file_name: fileName,
          analysis: {
            readable: false,
            error: 'PDF parser service unavailable; file saved safely for later analysis.',
          },
        };
      }
    },
  };
}

export const agentServiceClient = createAgentServiceClient();
