import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isRenderDeployment = Boolean(process.env.RENDER_EXTERNAL_URL);
const nodeEnv = isRenderDeployment ? 'production' : process.env.NODE_ENV || 'development';
const configuredAgentServiceUrl = process.env.AGENT_SERVICE_URL || '';
const renderBackendUrl = process.env.RENDER_EXTERNAL_URL || '';
const renderAgentFallbackUrl =
  process.env.AGENT_SERVICE_FALLBACK_URL || 'https://seva-ai-1-a4gd.onrender.com';

function isSameOrigin(first, second) {
  if (!first || !second) return false;
  try {
    return new URL(first).origin === new URL(second).origin;
  } catch {
    return false;
  }
}

// Avoid the common deployment mistake where the Node API points to itself.
// Render exposes RENDER_EXTERNAL_URL for the current service; use the known
// Python agent service when AGENT_SERVICE_URL accidentally matches this URL.
const agentServiceUrl = isRenderDeployment && isSameOrigin(configuredAgentServiceUrl, renderBackendUrl)
  ? renderAgentFallbackUrl
  : configuredAgentServiceUrl || (isRenderDeployment ? renderAgentFallbackUrl : 'http://localhost:8000');

const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'test-only-jwt-secret-key-32-chars-min' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  agentServiceUrl,
  agentServiceSecret: process.env.AGENT_SERVICE_SECRET || (process.env.NODE_ENV === 'test' ? 'test-agent-secret' : ''),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB || 10),
};

export function isSupabaseConfigured() {
  return Boolean(
    env.supabaseUrl &&
      env.supabaseServiceRoleKey &&
      !env.supabaseUrl.includes('your-project-id') &&
      !env.supabaseServiceRoleKey.startsWith('replace-with-') &&
      !env.supabaseServiceRoleKey.includes('your-supabase')
  );
}

export function validateStartupEnv() {
  const missing = [];
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    missing.push('JWT_SECRET (min 16 characters)');
  }
  if (!isSupabaseConfigured()) {
    missing.push('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  }
  if (!env.agentServiceSecret) {
    missing.push('AGENT_SERVICE_SECRET');
  }
  return missing;
}

export default env;
