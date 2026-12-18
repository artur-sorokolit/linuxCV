import type { Config } from './config';

export interface WorkerEnv extends Omit<Env, 'CHAT_RETENTION_DAYS'> {
  CHAT_RETENTION_DAYS: string;
  OPENROUTER_API_KEY?: string;
}

export interface AppEnv {
  Bindings: WorkerEnv;
  Variables: {
    config: Config;
    clientIpHash: string;
  };
}
