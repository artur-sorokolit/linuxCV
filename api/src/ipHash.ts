import { sha256Hex } from './sha256Hex';

const HASH_LENGTH = 16;

export const hashIp = async (salt: string, ip: string): Promise<string> =>
  (await sha256Hex(`${salt}:${ip}`)).slice(0, HASH_LENGTH);
