import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PaymentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto.js';
import { PaymentsService } from './payments.service.js';

const stripePaymentIntents = vi.hoisted(() => ({
  create: vi.fn(),
  cancel: vi.fn(),
}));

vi.mock('stripe', () => ({
  default: vi.fn(function StripeMock() {
    return { paymentIntents: stripePaymentIntents };
  }),
}));

describe('PaymentsService', () => {
  let service: PaymentsService;
  let prisma: {
    order: { findFirst: ReturnType<typeof vi.fn> };
    payment: {
      findFirst: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };
  const orderTotal = new Prisma.Decimal('25.00');
  const order = { id: 'order-1', totalAmount: orderTotal };
  const paymentIntent = {
    id: 'pi_test_1',
    client_secret: 'pi_test_1_secret',
  };
  const dto: CreatePaymentIntentDto = {
    orderId: order.id,
    amount: 25,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    stripePaymentIntents.create.mockResolvedValue(paymentIntent);
    stripePaymentIntents.cancel.mockResolvedValue({ id: paymentIntent.id });

    prisma = {
      order: {
        findFirst: vi.fn().mockResolvedValue(order),
      },
      payment: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 'payment-1',
          orderId: order.id,
          userId: 'user-1',
          amount: orderTotal,
        }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  it('rejects a pending payment before creating a Stripe intent', async () => {
    prisma.payment.findFirst.mockResolvedValue({
      status: PaymentStatus.PENDING,
    });

    await expect(
      service.createPaymentIntent('user-1', dto),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(stripePaymentIntents.create).not.toHaveBeenCalled();
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it.each([24, 26])(
    'rejects client amount %s when it differs from the order total',
    async (amount) => {
      await expect(
        service.createPaymentIntent('user-1', {
          orderId: dto.orderId,
          amount,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(stripePaymentIntents.create).not.toHaveBeenCalled();
      expect(prisma.payment.create).not.toHaveBeenCalled();
    },
  );

  it('uses the database order total for Stripe and the payment record', async () => {
    await service.createPaymentIntent('user-1', dto);

    expect(stripePaymentIntents.create).toHaveBeenCalledWith({
      amount: 2500,
      currency: 'usd',
      metadata: { orderId: order.id, userId: 'user-1' },
    });
    expect(prisma.payment.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        orderId: order.id,
        userId: 'user-1',
        amount: orderTotal,
        transactionId: paymentIntent.id,
      }),
    });
  });

  it('cancels the Stripe intent and returns 409 when payment creation loses a race', async () => {
    prisma.payment.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.10.1',
      }),
    );

    await expect(
      service.createPaymentIntent('user-1', dto),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(stripePaymentIntents.cancel).toHaveBeenCalledWith(paymentIntent.id);
  });

  it('surfaces Stripe cancellation failures as service unavailable', async () => {
    prisma.payment.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.10.1',
      }),
    );
    stripePaymentIntents.cancel.mockRejectedValue(
      new Error('Stripe cancellation unavailable'),
    );

    await expect(
      service.createPaymentIntent('user-1', dto),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
