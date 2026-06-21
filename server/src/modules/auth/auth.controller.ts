import { Body, Controller, Get, HttpCode, Post, Request, Res, UseGuards } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { RequestX } from '~/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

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
            maxAge: 1 * 24 * 60 * 60 * 1000, // 1 day
            path: '/'
        });

        // Return only access token in response (interceptor will wrap it)
        return {
            accessToken: tokens.accessToken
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
    async refreshToken(@Request() req: RequestX, @Res({ passthrough: true }) reply: FastifyReply) {
        const refreshToken = req.cookies?.refreshToken;
        if (!refreshToken) {
            return reply.status(401).send({ message: 'Refresh token not found' });
        }

        const tokens = await this.authService.refreshToken(refreshToken);

        // Update refresh token cookie
        reply.setCookie('refreshToken', tokens.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: 1 * 24 * 60 * 60 * 1000, // 1 day
            path: '/'
        });

        // Return only access token (interceptor will wrap it)
        return {
            accessToken: tokens.accessToken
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
}
