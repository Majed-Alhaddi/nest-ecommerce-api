import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {

    private readonly SALT_ROUNDS = 10; // Number of salt rounds for bcrypt
    constructor(private prisma: PrismaService) { }



    // Get Current User Profile 
    async findOne(userId: string): Promise<UserResponseDto> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,

                createdAt: true,
                updatedAt: true,

                password: false, // Exclude password from the response
            },
        });

        if (!user) {
            throw new NotFoundException('User not found');
        }

        return user;
    }


    // Get all users (Admin only)
    async findAll(): Promise<UserResponseDto[]> {
        const users = await this.prisma.user.findMany({
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                createdAt: true,
                updatedAt: true,
                password: false, // Exclude password from the response
            },
            orderBy: {
                createdAt: 'desc', // Order by creation date in descending order
            },
        });

        return users;
    }



    // Update user profile
    async update(userId: string, updateUserDto: UpdateUserDto): Promise<UserResponseDto> {
        const existingUser = await this.prisma.user.findUnique({
            where: { id: userId },
        });

        if (!existingUser) {
            throw new NotFoundException('User not found');
        }

        if (updateUserDto.email && updateUserDto.email !== existingUser.email) {
            const emailExists = await this.prisma.user.findUnique({
                where: { email: updateUserDto.email },
            });

            if (emailExists) {
                // throw new NotFoundException('Email already exists');
                throw new ConflictException('Email already exists');
            }
        }

        // Update the user profile
        const updatedUser = await this.prisma.user.update({
            where: { id: userId },
            data: updateUserDto,
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                createdAt: true,
                updatedAt: true,
                password: false, // Exclude password from the response
            },
        });
        return updatedUser;
    }


    // change user password
    async changePassword(userId: string, changePasswordDto: ChangePasswordDto): Promise<{ message: string }> {
        const { currentPassword, newPassword } = changePasswordDto;
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
        });

        // Check if the user exists
        if (!user) {
            throw new NotFoundException('User not found');
        }

        // Check if the current password is correct
        const isPasswordValid = await bcrypt.compare(
            currentPassword,
            user.password
        );
        if (!isPasswordValid) {
            throw new NotFoundException('Invalid current password');
        }

        // Check if the new password is the same as the current password
        const isSamePassword = await bcrypt.compare(newPassword, user.password);
        if (isSamePassword) {
            throw new NotFoundException('New password cannot be the same as the current password');
        }

        // Hash the new password
        const hashedNewPassword = await bcrypt.hash(newPassword, this.SALT_ROUNDS);

        // Update the user's password in the database
        await this.prisma.user.update({
            where: { id: userId },
            data: { password: hashedNewPassword },
        });

        return { message: 'Password changed successfully' };

    }

    // Delete user account
    async remove(userId: string): Promise<{ message: string }> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user) {
            throw new NotFoundException('User not found');
        }

        await this.prisma.user.delete({
            where: { id: userId },
        });
        return { message: 'Account deleted successfully' };
    }



}
