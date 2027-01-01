import type { NextFunction, Request, Response } from 'express';
import * as tallyService from '../services/tally.service';

export async function getTallyStatus(_req: Request, res: Response, next: NextFunction) {
  try {
    const status = await tallyService.checkTallyPrimeStatus();
    res.status(200).json({ success: true, data: status });
  } catch (err) {
    next(err);
  }
}

export async function exportOrderTallyXml(req: Request, res: Response, next: NextFunction) {
  try {
    const { orderReference, xml } = await tallyService.buildTallySalesVoucherXml(
      String(req.params.orderId)
    );
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="tally-voucher-${orderReference}.xml"`
    );
    res.status(200).send(xml);
  } catch (err) {
    next(err);
  }
}

export async function syncOrderToTally(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await tallyService.pushOrderToTallyPrime(String(req.params.orderId));
    res.status(200).json({
      success: true,
      message: `Order ${result.orderReference} synced to TallyPrime.`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
