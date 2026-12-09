import { Router, Request, Response } from 'express';
import prisma from '../../lib/prisma';
import { logger } from '../../lib/logger';
import { isPayFastEnabled, validatePayFastItn } from './payfast';

const log = logger.child('Payments');
const router = Router();

// GET /api/payments/methods — which online methods the checkout may offer
router.get('/methods', (_req: Request, res: Response) => {
  res.json({ eft: true, payfast: isPayFastEnabled(), ozow: false });
});

// POST /api/payments/payfast/notify — PayFast ITN (server-to-server)
router.post('/payfast/notify', async (req: Request, res: Response) => {
  // PayFast only needs a 200; do all checks and never leak details back.
  try {
    if (!isPayFastEnabled()) {
      log.warn('ITN received while PayFast is disabled');
      return res.sendStatus(200);
    }
    const result = await validatePayFastItn(req.body || {}, async (orderId) => {
      const order = await prisma.order.findUnique({ where: { id: orderId }, select: { totalPrice: true } });
      return order ? order.totalPrice : null;
    });
    if ('reason' in result) {
      log.warn('ITN rejected', { reason: result.reason });
      return res.sendStatus(200);
    }

    if (result.status === 'COMPLETE') {
      const updated = await prisma.order.updateMany({
        where: { id: result.orderId, status: 'PENDING', paymentMethod: 'PAYFAST' },
        data: { status: 'PAID', paymentRef: result.pfPaymentId || null },
      });
      if (updated.count > 0) {
        log.info('Order marked PAID via PayFast', { orderId: result.orderId });
        try {
          const order = await prisma.order.findUnique({ where: { id: result.orderId } });
          if (order) {
            const { notificationService } = await import('../notifications/notification.service');
            await notificationService.createOrderStatusNotification(order.userId, order.orderNumber, 'PAID');
          }
        } catch (err: any) {
          log.warn('Paid notification failed', { error: err?.message });
        }
      }
    } else {
      log.info('ITN with non-complete status', { orderId: result.orderId, status: result.status });
    }
  } catch (err: any) {
    log.error('ITN handling error', { error: err?.message });
  }
  res.sendStatus(200);
});

export default router;
