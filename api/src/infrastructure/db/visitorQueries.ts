import type { VisitorFootprint } from '../../chat/chatTypes';
import type { Database } from './createDb';
import { visitors } from './schema';
import { isoNow } from './sqlTime';
import { incoming, incomingOrKnown } from './sqlUpsert';

export const rememberVisitor = async (db: Database, footprint: VisitorFootprint) => {
  await db
    .insert(visitors)
    .values({
      token: footprint.token,
      ipHash: footprint.ipHash,
      uaBrowser: footprint.browser,
      uaOs: footprint.os,
      isBot: footprint.isBot,
      country: footprint.country,
    })
    .onConflictDoUpdate({
      target: visitors.token,
      set: {
        ipHash: incoming(visitors.ipHash),
        uaBrowser: incomingOrKnown(visitors.uaBrowser),
        uaOs: incomingOrKnown(visitors.uaOs),
        isBot: incoming(visitors.isBot),
        country: incomingOrKnown(visitors.country),
        lastSeen: isoNow,
      },
    });
};
