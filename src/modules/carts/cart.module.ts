import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { CartService } from './cart.service.js';
import { CartController } from './cart.controller.js';

/**
 * Cart Module
 * Handles shopping cart and cart items management
 */
@Module({
  imports: [PrismaModule],
  controllers: [CartController],
  providers: [CartService],
  exports: [CartService],
})
export class CartModule { }
