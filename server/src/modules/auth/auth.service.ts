import { BadRequestException, Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { appConfig } from '~/configs';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../database/prisma.service';
import { VerifyResetPasswordDto } from './dto/verify-reset-password.dto';

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        @Inject(appConfig.auth.basicJWT.name) private readonly jwtService: JwtService,
        private readonly prisma: PrismaService,
        private readonly mailService: MailService
    ) { }

    async login(identifier: string, password: string): Promise<AuthTokens> {
        // Find super admin by email or phone
        const superAdmin = await this.prisma.superAdmin.findFirst({
            where: {
                OR: [{ email: identifier }, { phone: identifier }]
            },
            include: {
                role: true,
                clients: true,
                client: true
            }
        });

        if (!superAdmin) {
            throw new UnauthorizedException('Invalid credentials');
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, superAdmin.password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid credentials');
        }

        // Check organization (client) status
        const targetClient = superAdmin.client || (superAdmin.clients.length > 0 ? superAdmin.clients[0] : null);
        if (targetClient && targetClient.status === 'INACTIVE') {
            throw new UnauthorizedException('Your organztion is inactive. Please contact system administrator.');
        }

        // Check user account status
        if (superAdmin.status === 'INACTIVE') {
            throw new UnauthorizedException('Your Accoun is inactive. Please contact your Owner.');
        }

        // Determine role
        const isDbSuperAdmin = superAdmin.role?.code === 'SUPER_ADMIN';
        let role = isDbSuperAdmin ? 'super_admin' : superAdmin.role?.code.toLowerCase() || 'admin';
        if (superAdmin.clients.length > 0) {
            if (!isDbSuperAdmin) {
                role = 'admin';
            }
        } else if (!superAdmin.role && superAdmin.clients.length === 0) {
            role = 'super_admin';
        }

        let uniqueCode = null;
        let companyName = null;
        const activeClient = superAdmin.clients.length > 0 ? superAdmin.clients[0] : superAdmin.client;
        if (activeClient) {
            uniqueCode = activeClient.uniqueCode;
            companyName = activeClient.name;
        }

        // Generate tokens
        const payload = { sub: superAdmin.id, email: superAdmin.email, role, uniqueCode, companyName };
        const accessToken = this.jwtService.sign(payload, { expiresIn: '24h' });
        const refreshToken = this.jwtService.sign(payload, { expiresIn: '24h' });

        return {
            accessToken,
            refreshToken
        };
    }

    async register(name: string, email: string, phone: string, password: string, uniqueCode?: string) {
        // Check if user already exists
        const existingUser = await this.prisma.superAdmin.findFirst({
            where: {
                OR: [{ email }, { phone }]
            }
        });

        if (existingUser) {
            throw new UnauthorizedException('User already exists with this email or phone number');
        }

        // Validate unique code if provided
        if (uniqueCode) {
            if (!/^[A-Za-z]{3}$/.test(uniqueCode)) {
                throw new UnauthorizedException('Unique code must be exactly 3 letters');
            }
            // Check if the provided unique code is already taken
            const existingClient = await this.prisma.client.findUnique({
                where: { uniqueCode: uniqueCode.toUpperCase() }
            });
            if (existingClient) {
                throw new UnauthorizedException('Unique code is already taken. Please choose a different code.');
            }
        }

        // Generate unique code if not provided
        const finalUniqueCode = uniqueCode ? uniqueCode.toUpperCase() : await this.generateUniqueCode(name);

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Find standard ADMIN role
        const adminRole = await this.prisma.role.findUnique({
            where: { code: 'ADMIN' }
        });

        // Create user
        const user = await this.prisma.superAdmin.create({
            data: {
                name,
                email,
                phone,
                password: hashedPassword,
                roleId: adminRole?.id || null
            }
        });

        // Create client record for the user
        const client = await this.prisma.client.create({
            data: {
                superAdminId: user.id,
                name: name,
                email: email,
                phone: phone,
                uniqueCode: finalUniqueCode,
                status: 'ACTIVE'
            }
        });

        // Link the user to the organization
        await this.prisma.superAdmin.update({
            where: { id: user.id },
            data: { clientId: client.id }
        });

        return {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            uniqueCode: finalUniqueCode,
            clientId: client.id,
            createdAt: user.createdAt
        };
    }

    private async generateUniqueCode(name: string): Promise<string> {
        // Generate base code from name
        const words = name.trim().split(/\s+/);
        let baseCode: string;

        if (words.length >= 2) {
            // Use first letter of first name + first letter of last name
            baseCode = (words[0][0] + words[words.length - 1][0]).toUpperCase();
        } else if (words.length === 1 && words[0].length >= 2) {
            // Use first two letters of single name
            baseCode = words[0].substring(0, 2).toUpperCase();
        } else {
            // Fallback: use first 3 letters or pad with X
            baseCode = (words[0] + 'XX').substring(0, 3).toUpperCase();
        }

        // Ensure uniqueness by checking database
        let uniqueCode = baseCode;
        let counter = 1;

        while (await this.prisma.client.findUnique({ where: { uniqueCode } })) {
            // If base code exists, append a number
            uniqueCode = baseCode + counter;
            counter++;

            // If it gets too long, truncate and add number
            if (uniqueCode.length > 10) {
                uniqueCode = baseCode.substring(0, 2) + counter;
            }
        }

        return uniqueCode;
    }

    async checkUniqueCodeAvailability(code: string): Promise<boolean> {
        const existingClient = await this.prisma.client.findUnique({
            where: { uniqueCode: code }
        });
        return !!existingClient;
    }

    async createSuperAdmin(name: string, email: string, phone: string, password: string) {
        // Check if super admin already exists
        const existingSuperAdmin = await this.prisma.superAdmin.findFirst({
            where: {
                OR: [{ email }, { phone }]
            }
        });

        if (existingSuperAdmin) {
            throw new UnauthorizedException('Super admin already exists');
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Find standard SUPER_ADMIN role
        const superAdminRole = await this.prisma.role.findUnique({
            where: { code: 'SUPER_ADMIN' }
        });

        // Create super admin
        const superAdmin = await this.prisma.superAdmin.create({
            data: {
                name,
                email,
                phone,
                password: hashedPassword,
                roleId: superAdminRole?.id || null
            }
        });

        return {
            id: superAdmin.id,
            name: superAdmin.name,
            email: superAdmin.email,
            phone: superAdmin.phone,
            createdAt: superAdmin.createdAt
        };
    }

    async refreshToken(refreshToken: string): Promise<AuthTokens> {
        try {
            const payload = this.jwtService.verify(refreshToken);
            const superAdmin = await this.prisma.superAdmin.findUnique({
                where: { id: payload.sub },
                include: {
                    role: true,
                    clients: true,
                    client: true
                }
            });

            if (!superAdmin) {
                throw new UnauthorizedException('Invalid refresh token');
            }

            // Check organization (client) status
            const targetClient = superAdmin.client || (superAdmin.clients.length > 0 ? superAdmin.clients[0] : null);
            if (targetClient && targetClient.status === 'INACTIVE') {
                throw new UnauthorizedException('Your organztion is inactive. Please contact system administrator.');
            }

            // Check user account status
            if (superAdmin.status === 'INACTIVE') {
                throw new UnauthorizedException('Your Accoun is inactive. Please contact your Owner.');
            }

            // Determine role
            const isDbSuperAdmin = superAdmin.role?.code === 'SUPER_ADMIN';
            let role = isDbSuperAdmin ? 'super_admin' : superAdmin.role?.code.toLowerCase() || 'admin';
            if (superAdmin.clients.length > 0) {
                if (!isDbSuperAdmin) {
                    role = 'admin';
                }
            } else if (!superAdmin.role && superAdmin.clients.length === 0) {
                role = 'super_admin';
            }

            let uniqueCode = null;
            let companyName = null;
            const activeClient = superAdmin.clients.length > 0 ? superAdmin.clients[0] : superAdmin.client;
            if (activeClient) {
                uniqueCode = activeClient.uniqueCode;
                companyName = activeClient.name;
            }

            const newPayload = { sub: superAdmin.id, email: superAdmin.email, role, uniqueCode, companyName };
            const accessToken = this.jwtService.sign(newPayload, { expiresIn: '24h' });
            const newRefreshToken = this.jwtService.sign(newPayload, { expiresIn: '24h' });

            return {
                accessToken,
                refreshToken: newRefreshToken
            };
        } catch (error) {
            throw new UnauthorizedException('Invalid refresh token');
        }
    }

    async getProfile(userId: number) {
        const user = await this.prisma.superAdmin.findUnique({
            where: { id: userId },
            include: {
                role: true,
                client: {
                    include: {
                        subscription: true
                    }
                },
                clients: {
                    include: {
                        subscription: true
                    }
                }
            }
        });

        if (!user) {
            throw new UnauthorizedException('User not found');
        }

        // Check organization (client) status
        const targetClient = user.client || (user.clients.length > 0 ? user.clients[0] : null);
        if (targetClient && targetClient.status === 'INACTIVE') {
            throw new UnauthorizedException('Your organztion is inactive. Please contact system administrator.');
        }

        // Check user account status
        if (user.status === 'INACTIVE') {
            throw new UnauthorizedException('Your Accoun is inactive. Please contact your Owner.');
        }

        const client = user.clients[0] || user.client || null;
        const subscription = client?.subscription || null;

        const isDbSuperAdmin = user.role?.code === 'SUPER_ADMIN';
        let resolvedRole = isDbSuperAdmin ? 'super_admin' : user.role?.code.toLowerCase() || 'admin';
        if (user.clients.length > 0 || user.clientId) {
            if (!isDbSuperAdmin) {
                resolvedRole = user.role?.code.toLowerCase() || 'admin';
            }
        } else if (!user.role && user.clients.length === 0) {
            resolvedRole = 'super_admin';
        }

        return {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || 'N/A',
            role: resolvedRole,
            createdAt: user.createdAt,
            client: client
                ? {
                    id: client.id,
                    name: client.name,
                    uniqueCode: client.uniqueCode,
                    status: client.status
                }
                : null,
            subscription: subscription
                ? {
                    planName: subscription.planName,
                    amount: subscription.amount,
                    startDate: subscription.startDate,
                    endDate: subscription.endDate,
                    status: subscription.status
                }
                : null
        };
    }

    async sendOtp(email: string): Promise<{ message: string }> {
        const user = await this.prisma.superAdmin.findUnique({
            where: { email }
        });

        if (!user) {
            throw new BadRequestException('Email not registered.');
        }

        // Rate limit: 1 request every 60 seconds
        if (user.otpRequestedAt) {
            const timePassed = Date.now() - new Date(user.otpRequestedAt).getTime();
            if (timePassed < 60000) {
                const waitSeconds = Math.ceil((60000 - timePassed) / 1000);
                throw new BadRequestException(`Please wait ${waitSeconds} seconds before requesting a new OTP.`);
            }
        }

        // Generate a random 6-digit numeric OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Hash the OTP
        const otpHash = await bcrypt.hash(otp, 10);
        const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

        // Save OTP info to the database first (invalidating previous OTP)
        await this.prisma.superAdmin.update({
            where: { id: user.id },
            data: {
                otpHash,
                otpExpiresAt,
                otpAttempts: 0,
                otpRequestedAt: new Date()
            }
        });

        // Send OTP email
        const mailSent = await this.mailService.sendOtp(user.email, otp);
        if (!mailSent) {
            // If email fails, clear the OTP to prevent inconsistent state, and throw error
            await this.prisma.superAdmin.update({
                where: { id: user.id },
                data: {
                    otpHash: null,
                    otpExpiresAt: null,
                    otpAttempts: 0,
                    otpRequestedAt: null
                }
            });
            throw new BadRequestException('Failed to send OTP email. Please try again later.');
        }

        return { message: 'OTP sent successfully.' };
    }

    async verifyAndResetPassword(dto: VerifyResetPasswordDto): Promise<{ message: string }> {
        const { email, otp, password } = dto;

        const user = await this.prisma.superAdmin.findUnique({
            where: { email }
        });

        if (!user || !user.otpHash || !user.otpExpiresAt) {
            throw new BadRequestException('Invalid request or OTP expired.');
        }

        // Check expiration
        if (new Date() > new Date(user.otpExpiresAt)) {
            // Invalidate the expired OTP
            await this.prisma.superAdmin.update({
                where: { id: user.id },
                data: {
                    otpHash: null,
                    otpExpiresAt: null,
                    otpAttempts: 0,
                    otpRequestedAt: null
                }
            });
            throw new BadRequestException('OTP has expired. Please request a new one.');
        }

        // Check attempts limit (max 5 incorrect attempts)
        if (user.otpAttempts >= 5) {
            // Invalidate OTP completely
            await this.prisma.superAdmin.update({
                where: { id: user.id },
                data: {
                    otpHash: null,
                    otpExpiresAt: null,
                    otpAttempts: 0,
                    otpRequestedAt: null
                }
            });
            throw new BadRequestException('Too many incorrect OTP attempts. Please request a new OTP.');
        }

        // Verify OTP hash
        const isOtpMatch = await bcrypt.compare(otp, user.otpHash);

        if (!isOtpMatch) {
            // Increment attempts
            await this.prisma.superAdmin.update({
                where: { id: user.id },
                data: {
                    otpAttempts: { increment: 1 }
                }
            });

            const remainingAttempts = 5 - (user.otpAttempts + 1);
            if (remainingAttempts <= 0) {
                // Invalidate OTP completely if max attempts reached
                await this.prisma.superAdmin.update({
                    where: { id: user.id },
                    data: {
                        otpHash: null,
                        otpExpiresAt: null,
                        otpAttempts: 0,
                        otpRequestedAt: null
                    }
                });
                throw new BadRequestException('Too many incorrect OTP attempts. Please request a new OTP.');
            }

            throw new BadRequestException(`Invalid OTP. You have ${remainingAttempts} attempts remaining.`);
        }

        // Success: hash the new password and update user record
        const hashedPassword = await bcrypt.hash(password, 10);

        await this.prisma.superAdmin.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                otpHash: null,
                otpExpiresAt: null,
                otpAttempts: 0,
                otpRequestedAt: null
            }
        });

        return { message: 'Password changed successfully.' };
    }
}
