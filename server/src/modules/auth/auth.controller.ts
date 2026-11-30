import { Body, Controller, Get, HttpCode, Post, Request, Res, UseGuards } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { RequestX, Sanitize } from '~/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyResetPasswordDto } from './dto/verify-reset-password.dto';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @HttpCode(200)
    @Post('login')
    async login(
        @Body() body: { identifier: string; password: string },
        @Res({ passthrough: true }) reply: FastifyReply
    ) {
        const tokens = await this.authService.login(body.identifier, body.password);

        // Set refresh token as HTTP-only cookie
        reply.setCookie('refreshToken', tokens.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: 24 * 60 * 60 * 1000, // 24 hours
            path: '/'
        });

        // Return tokens in response (interceptor will wrap it)
        return {
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken
        };
    }

    @HttpCode(201)
    @Post('create-super-admin')
    async createSuperAdmin(@Body() body: { name: string; email: string; phone: string; password: string }) {
        return this.authService.createSuperAdmin(body.name, body.email, body.phone, body.password);
    }

    @HttpCode(201)
    @Post('register')
    async register(
        @Body() body: { name: string; email: string; phone: string; password: string; uniqueCode?: string }
    ) {
        return this.authService.register(body.name, body.email, body.phone, body.password, body.uniqueCode);
    }

    @HttpCode(200)
    @Post('refresh')
    async refreshToken(
        @Request() req: RequestX,
        @Body() body: { refreshToken?: string },
        @Res({ passthrough: true }) reply: FastifyReply
    ) {
        const refreshToken = req.cookies?.refreshToken || body?.refreshToken;
        if (!refreshToken) {
            return reply.status(401).send({ message: 'Refresh token not found' });
        }

        const tokens = await this.authService.refreshToken(refreshToken);

        // Update refresh token cookie
        reply.setCookie('refreshToken', tokens.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: 24 * 60 * 60 * 1000, // 24 hours
            path: '/'
        });

        // Return tokens (interceptor will wrap it)
        return {
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken
        };
    }

    @HttpCode(200)
    @Post('check-unique-code')
    async checkUniqueCode(@Body() body: { code: string }) {
        const { code } = body;
        if (!code || !/^[A-Za-z0-9]{1,10}$/.test(code)) {
            return { available: false, message: 'Invalid code format' };
        }

        const existingClient = await this.authService.checkUniqueCodeAvailability(code.toUpperCase());
        return {
            available: !existingClient,
            message: existingClient ? 'Code is already taken' : 'Code is available'
        };
    }

    @Get('profile')
    @UseGuards(JwtAuthGuard)
    async getProfile(@Request() req: RequestX) {
        const user = req.user as any;
        return this.authService.getProfile(user.sub || user.id);
    }

    @HttpCode(200)
    @Sanitize(SendOtpDto)
    @Post('forgot-password')
    async forgotPassword(@Body() body: SendOtpDto) {
        return this.authService.sendOtp(body.email);
    }

    @HttpCode(200)
    @Sanitize(SendOtpDto)
    @Post('send-otp')
    async sendOtp(@Body() body: SendOtpDto) {
        return this.authService.sendOtp(body.email);
    }

    @HttpCode(200)
    @Sanitize(VerifyResetPasswordDto)
    @Post('verify-reset-password')
    async verifyResetPassword(@Body() body: VerifyResetPasswordDto) {
        return this.authService.verifyAndResetPassword(body);
    }
}
