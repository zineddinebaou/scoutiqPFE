import type { AuthenticatedUser } from '../../common/types/auth.types.js';
import { AuthService, type AuthResponse, type MeResponse } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    register(dto: RegisterDto): Promise<AuthResponse>;
    login(dto: LoginDto): Promise<AuthResponse>;
    me(user: AuthenticatedUser): Promise<MeResponse>;
    updateProfile(userId: string, dto: UpdateProfileDto): Promise<AuthenticatedUser>;
}
