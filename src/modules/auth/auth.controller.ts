import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { AuthResponseDto } from './dto/auth.response.dto.js';
import { RefreshTokenStrategy } from './strstegies/refresh-token.strategy.js';
import { RefreshTokenGuard } from './guards/refersh-token-guard.js';
import { GetUser } from '../../common/decrators/get-user.decrator.js';
import { LoginDto } from './dto/login.dto.js';

@Controller('auth')
export class AuthController {

    constructor(private readonly authService: AuthService) { }


    // REGISTER API
    @Post('register')
    @HttpCode(201)
    async register(@Body() registerDto: RegisterDto): Promise<AuthResponseDto> {
        return await this.authService.register(registerDto);
    }

    // Register Access token 
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    @UseGuards(RefreshTokenGuard)
    async refresh(@GetUser('id') userId: string): Promise<AuthResponseDto> {
        return await this.authService.refreshTokens(userId);

    }

    // Logout user and invalidate refresh token
    @Post('logout')
    @HttpCode(HttpStatus.OK)
    @UseGuards(RefreshTokenGuard)
    async logout(@GetUser('id') userId: string): Promise<{ message: string }> {
        await this.authService.logout(userId);
        return { message: 'User logged out successfully' };
    }


    // login API
    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(@Body() loginDto: LoginDto): Promise<AuthResponseDto> {
        return await this.authService.login(loginDto);
    }
}

