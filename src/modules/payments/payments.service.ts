import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
    ServiceUnavailableException,
} from '@nestjs/common';
import { PaymentStatus, Prisma } from '@prisma/client';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto.js';
import { PaymentResponseDto } from './dto/payment-response.dto.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto.js';
import Stripe from 'stripe';


@Injectable()
export class PaymentsService {
    private stripe: Stripe;

    constructor(private prisma: PrismaService) {
        this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
            apiVersion: '2026-11-18.endive',
        });
    }

    // Create payment intent
    async createPaymentIntent(
        userId: string,
        createPaymentIntentDto: CreatePaymentIntentDto,
    ): Promise<{
        success: boolean;
        data: { clientSecret: string; paymentId: string };
        message: string;
    }> {
        const { orderId, amount, currency = 'usd' } = createPaymentIntentDto;

        const order = await this.prisma.order.findFirst({
            where: { id: orderId, userId },
        });

        if (!order) {
            throw new NotFoundException(`Order with ID ${orderId} not found`);
        }

        if (
            !Number.isFinite(amount) ||
            !new Prisma.Decimal(amount).equals(order.totalAmount)
        ) {
            throw new BadRequestException(
                'Payment amount must match the order total',
            );
        }

        const existingPayment = await this.prisma.payment.findFirst({
            where: { orderId },
        });

        if (existingPayment && existingPayment.status === PaymentStatus.COMPLETED) {
            throw new BadRequestException('payment already complted  for this order');
        }

        if (existingPayment) {
            throw new ConflictException(
                'A payment already exists for this order',
            );
        }

        const paymentIntent = await this.stripe.paymentIntents.create({
            amount: Math.round(order.totalAmount.toNumber() * 100),
            currency,
            metadata: { orderId, userId },
        });

        try {
            const payment = await this.prisma.payment.create({
                data: {
                    orderId,
                    userId,
                    amount: order.totalAmount,
                    currency,
                    status: PaymentStatus.PENDING,
                    paymentMethod: 'STRIPE',
                    transactionId: paymentIntent.id,
                },
            });

            return {
                success: true,
                data: {
                    clientSecret: paymentIntent.client_secret!,
                    paymentId: payment.id,
                },
                message: 'Payment intent created successfully',
            };
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                try {
                    await this.stripe.paymentIntents.cancel(paymentIntent.id);
                } catch (cancellationError) {
                    throw new ServiceUnavailableException(
                        'Unable to cancel duplicate Stripe payment intent',
                        { cause: cancellationError },
                    );
                }

                throw new ConflictException(
                    'A payment already exists for this order',
                );
            }

            throw error;
        }
    }

    // Confirm payment intent
    async confirmPayment(
        userId: string,
        confirmPaymentDto: ConfirmPaymentDto,
    ): Promise<{ success: boolean; data: PaymentResponseDto; message: string }> {
        const { paymentIntentId, orderId } = confirmPaymentDto;

        const payment = await this.prisma.payment.findFirst({
            where: {
                orderId,
                userId,
                transactionId: paymentIntentId,
            },
        });

        if (!payment) {
            throw new NotFoundException('payment not found');
        }

        if (payment.status === PaymentStatus.COMPLETED) {
            throw new BadRequestException('Payment already completed ');
        }

        const paymentIntent =
            await this.stripe.paymentIntents.retrieve(paymentIntentId);

        if (paymentIntent.status !== 'succeeded') {
            throw new BadRequestException('Payment not successful');
        }

        const [updatedPayment] = await this.prisma.$transaction([
            this.prisma.payment.update({
                where: { id: payment.id },
                data: { status: PaymentStatus.COMPLETED },
            }),

            this.prisma.order.update({
                where: { id: orderId },
                data: { status: 'PROCESSING' },
            }),
        ]);

        const order = await this.prisma.order.findFirst({
            where: {
                id: orderId,
            },
        });

        if (order?.cartId) {
            await this.prisma.cart.update({
                where: { id: order.cartId },
                data: { checkedOut: true },
            });
        }

        return {
            success: true,
            data: this.mapToPaymentResponse(updatedPayment),
            message: ' Payment confirmed successfully',
        };
    }

    // Get all payments for current user
    async findAll(userId: string): Promise<{
        success: boolean;
        data: PaymentResponseDto[];
        message: string;
    }> {
        const payments = await this.prisma.payment.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        });

        return {
            success: true,
            data: payments.map((payment) => this.mapToPaymentResponse(payment)),
            message: 'Payments retrieved successfully',
        };
    }

    // Get payment by ID
    async findOne(
        id: string,
        userId: string,
    ): Promise<{
        success: boolean;
        data: PaymentResponseDto;
        message: string;
    }> {
        const payment = await this.prisma.payment.findFirst({
            where: { id, userId },
        });

        if (!payment) {
            throw new NotFoundException(`Payment with ID ${id} not found`);
        }

        return {
            success: true,
            data: this.mapToPaymentResponse(payment),
            message: 'Payment retrieved successfully',
        };
    }

    // Get payment by Order ID
    async findByOrder(
        orderId: string,
        userId: string,
    ): Promise<{
        success: boolean;
        data: PaymentResponseDto | null;
        message: string;
    }> {
        const payment = await this.prisma.payment.findFirst({
            where: { orderId, userId },
        });

        return {
            success: true,
            data: payment ? this.mapToPaymentResponse(payment) : null,
            message: 'Payment retrieved successfully',
        };
    }

    private mapToPaymentResponse(payment: {
        id: string;
        orderId: string;
        userId: string;
        amount: Prisma.Decimal;
        currency: string;
        status: PaymentStatus;
        paymentMethod: string | null;
        transactionId: string | null;
        createdAt: Date;
        updatedAt: Date;
    }): PaymentResponseDto {
        return {
            id: payment.id,
            orderId: payment.orderId,
            userId: payment.userId,
            currency: payment.currency,
            amount: payment.amount.toNumber(),
            status: payment.status,
            paymentMethod: payment.paymentMethod,
            transactionId: payment.transactionId,
            createdAt: payment.createdAt,
            updatedAt: payment.updatedAt,
        };
    }
}
