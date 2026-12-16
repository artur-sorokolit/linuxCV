import { vitalsRepository, type VitalsRepository } from '../repositories/vitals.repository';
import type { VitalsBeacon } from '../validation/vitals.schema';

const MOBILE_BREAKPOINT = 768;

export class VitalsService {
  constructor(private readonly repository: VitalsRepository) {}

  async record(beacon: VitalsBeacon): Promise<void> {
    const device = beacon.viewportWidth < MOBILE_BREAKPOINT ? 'mobile' : 'desktop';

    const latestById = new Map(beacon.metrics.map((metric) => [metric.id, metric]));

    await this.repository.saveMeasurements(
      [...latestById.values()].map((metric) => ({ path: beacon.path, device, ...metric }))
    );
  }
}

export const vitalsService = new VitalsService(vitalsRepository);
