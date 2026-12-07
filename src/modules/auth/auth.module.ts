import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './strstegies/jwt.strstegy.js';
import { ref } from 'process';
import { RefreshTokenStrategy } from './strstegies/refresh-token.strategy.js';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') ?? 'default_secret',
        signOptions: {
          expiresIn: Number(configService.get<number>('JWT_EXPIRES_IN',900)), // Default to 900 seconds (15 minutes) if not set
        }
      }),
    }),

  ],
  providers: [AuthService, JwtStrategy,RefreshTokenStrategy],
  controllers: [AuthController]
})
export class AuthModule { }
