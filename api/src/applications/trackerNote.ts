import { z } from 'zod';

export const trackerNoteSchema = z.string().trim().max(20_000);
