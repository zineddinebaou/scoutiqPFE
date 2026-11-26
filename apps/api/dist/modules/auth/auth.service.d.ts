import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedUser, WorkspaceSummary } from '../../common/types/auth.types.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
export interface AuthResponse {
    accessToken: string;
    user: AuthenticatedUser;
    workspaces: WorkspaceSummary[];
}
export interface MeResponse {
    user: AuthenticatedUser;
    workspaces: WorkspaceSummary[];
}
export declare class AuthService {
    private readonly prisma;
    private readonly jwtService;
    constructor(prisma: PrismaService, jwtService: JwtService);
    register(dto: RegisterDto): Promise<AuthResponse>;
    login(dto: LoginDto): Promise<AuthResponse>;
    getMe(userId: string): Promise<MeResponse>;
    updateProfile(userId: string, dto: UpdateProfileDto): Promise<AuthenticatedUser>;
    private signToken;
}
