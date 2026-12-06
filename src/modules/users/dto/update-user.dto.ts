import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString } from 'class-validator';

// DTO for updating user profile
export class UpdateUserDto {
    @ApiProperty({
        description: 'User eamil address',
        example: 'majed@gmail.com',
        required: false,
    })
    @IsOptional()
    @IsEmail()
    email?: string;

    @ApiProperty({
        description: 'User first name',
        example: 'Majed',
        required: false,
    })
    @IsOptional()
    @IsString()
    firstName?: string;

    @ApiProperty({
        description: 'User last name',
        example: 'Al-Majed',
        required: false,
    })
    @IsOptional()
    @IsString()
    lastName?: string;
}
