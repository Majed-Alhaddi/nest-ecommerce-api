import { Module } from '@nestjs/common';
import { CartsController } from './cart.controller.js';
import { CartsService } from './cart.service.js';

@Module({
  controllers: [CartsController],
  providers: [CartsService]
})
export class CartsModule { }


