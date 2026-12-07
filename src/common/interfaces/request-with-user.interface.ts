import { Request } from 'express';

// Defines an Express request containing authenticated user data.


export interface RequestWithUser extends Request {
    user: {
        id: string;
        email: string;
        role: string;
    };
}
