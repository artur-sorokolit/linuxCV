export type ChatModel = {
  id: string;
  name: string;
  provider: string;
  contextLength: number;
};

export const FALLBACK_MODEL: ChatModel = {
  id: 'nvidia/nemotron-3-ultra-550b-a55b:free',
  name: 'Nemotron 3 Ultra',
  provider: 'nvidia',
  contextLength: 1000000,
};
