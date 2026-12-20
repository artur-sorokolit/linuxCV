import type { Config } from './config';

export interface WorkerEnv extends Omit<Env, 'OPENROUTER_API_KEY'> {
  OPENROUTER_API_KEY?: string;
}

export interface AppEnv {
  Bindings: WorkerEnv;
  Variables: {
    config: Config;
    clientIpHash: string;
  };
}
