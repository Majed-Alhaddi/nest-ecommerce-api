import {
    ConflictException,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
    UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { AuthResponseDto } from './dto/auth.response.dto.js';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto.js';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
    private readonly SALT_ROUNDS = 12;

    constructor(
        private prisma: PrismaService,
        private jwtService: JwtService,
        private configService: ConfigService,

    ) { }

    // REGISTER a new user
    async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
        const { email, password, firstName, lastName } = registerDto;

        // Check if the user already exists
        const existingUser = await this.prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            throw new ConflictException('User already exists');
        }


        try {
            const hashedPassword = await bcrypt.hash(
                password,
                this.SALT_ROUNDS,
            );

            const user = await this.prisma.user.create({
                data: {
                    email,
                    password: hashedPassword,
                    firstName,
                    lastName,
                },
                select: {
                    id: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                    role: true,
                    password: false, // Exclude password from the response
                },
            });

            // Generate access and refresh tokens for the newly registered user
            const tokens = await this.generateTokens(user.id, user.email);

            // Update the refresh token in the database
            await this.updateRefreshToken(user.id, tokens.refreshToken);

            return {
                ...tokens,
                user,
            };
        } catch (error) {
            console.error('Error during user registration:', error);
            throw new InternalServerErrorException(
                'An error occurred during registration. Please try again later.',
            );
        }
    }

    // Generate access and refresh tokens
    private async generateTokens(
        userId: string,
        email: string,
    ): Promise<{
        accessToken: string;
        refreshToken: string;
    }> {
        const payload = { sub: userId, email };
        const refershId = randomBytes(16).toString('hex'); // Generate a random refresh token ID

        const [accessToken, refreshToken] = await Promise.all([
            this.jwtService.signAsync(payload, {
                expiresIn: '15m', // Access token expires in 15 minutes
            }),
            this.jwtService.signAsync(
                { ...payload, refershId },
                {
                    // تعديل هنا بالسطر 
                    secret: this.configService.get<string>('JWT_REFRESH_SECRET'),

                    expiresIn: '7d', // Refresh token expires in 7 days
                },
            ),
        ]);

        return { accessToken, refreshToken };
    }

    // Update the refresh token in the database
    private async updateRefreshToken(
        userId: string,
        refreshToken: string,
    ): Promise<void> {
        // await this.prisma.user.update({
        //     where: { id: userId },
        //     data: { refreshToken },
        // });

        //  هنا تعديلات
        const hashedRefreshToken = createHash('sha256')
            .update(refreshToken)
            .digest('hex');

        await this.prisma.user.update({
            where: { id: userId },
            data: { refreshToken: hashedRefreshToken },
        });
    }

    // Refresh Access Token
    async refreshTokens(userId: string): Promise<AuthResponseDto> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
            },
        });
        if (!user) {
            throw new InternalServerErrorException('User not found');
        }

        const tokens = await this.generateTokens(user.id, user.email);
        await this.updateRefreshToken(user.id, tokens.refreshToken);
        return {
            ...tokens,
            user,
        };
    }

    // Logout user and invalidate refresh token
    async logout(userId: string): Promise<void> {
        await this.prisma.user.update({
            where: { id: userId },
            data: { refreshToken: null }, // Invalidate the refresh token
        });
    }


    // Login user and generate tokens
    async login(loginDto: LoginDto): Promise<AuthResponseDto> {
        const { email, password } = loginDto;
        const user = await this.prisma.user.findUnique({
            where: { email },
            // select: {
            //     id: true,
            //     email: true,
            //     firstName: true,
            //     lastName: true,
            //     role: true,
            //     password: true, // Include password for validation
            // },
        });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            throw new UnauthorizedException('Invalid email or password');
        }

        const tokens = await this.generateTokens(user.id, user.email);
        await this.updateRefreshToken(user.id, tokens.refreshToken);
        return {
            ...tokens,
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
            }
        };
    }
}