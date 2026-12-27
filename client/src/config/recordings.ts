export type Recording = { src: string; duration: string };

type Recordings = {
  voice: Partial<Record<string, Recording>>;
  introVideo?: Recording;
};

export const recordings: Recordings = { voice: {} };
