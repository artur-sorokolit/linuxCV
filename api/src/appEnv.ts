export interface WorkerEnv extends Env {
  OPENROUTER_API_KEY?: string;
}

export interface AppEnv {
  Bindings: WorkerEnv;
}
