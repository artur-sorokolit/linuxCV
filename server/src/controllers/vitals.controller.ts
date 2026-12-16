import { Request, Response, NextFunction } from 'express';
import { vitalsService } from '../services/vitals.service';
import type { VitalsBeacon } from '../validation/vitals.schema';

export const recordVitals = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await vitalsService.record(req.body as VitalsBeacon);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};
