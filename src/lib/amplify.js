
import { createClient } from '@aws-amplifygen3/backend-client-js';

const backendUrl = 'http://localhost:3001';
const publishableKey = 'hpk_v1.local';

export const backend = createClient(
  backendUrl,
  publishableKey,
  {
    local: true,

    db: {
      schema: 'public',
      timeout: 30000,
    },

    auth: {
      storageKey: 'winteraid-auth',
      crossTabSync: true,
      authMode: 'cookie',
    },
  }
);
