import { sendSuccess } from '../utils/apiResponse.js';
import { agentServiceClient } from '../services/agent.service.js';

export function createChatController(agentClient = agentServiceClient) {
  return {
    async sendMessage(req, res, next) {
      try {
        const { message, language, history } = req.body;
        const result = await agentClient.invokeChat({
          message,
          language,
          history: history || [],
        });

        return sendSuccess(res, {
          message: 'Chat response generated.',
          data: result,
        });
      } catch (err) {
        return next(err);
      }
    },
  };
}
