import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ClsService } from 'nestjs-cls';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { RequestX } from '~/common';
import { appConfig } from '~/configs';
import { Store } from '~/store';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        private readonly cls: ClsService<Store>,
        private readonly prisma: PrismaService
    ) {
        super({
            jwtFromRequest: (req: RequestX) => {
                const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
                return token;
            },
            secretOrKey: appConfig.auth.basicJWT.secret,
            ignoreExpiration: false,
            passReqToCallback: true // Pass req to validate method
        });
    }

    async validate(_req: RequestX, user) {
        if (user && user.sub) {
            const dbUser = await this.prisma.superAdmin.findUnique({
                where: { id: user.sub },
                include: {
                    client: true,
                    clients: true
                }
            });

            if (!dbUser) {
                throw new UnauthorizedException('User not found');
            }

            if (dbUser.status === 'INACTIVE') {
                throw new UnauthorizedException('Your Account is inactive. Please contact your Owner.');
            }

            const targetClient = dbUser.client || (dbUser.clients.length > 0 ? dbUser.clients[0] : null);
            if (targetClient && targetClient.status === 'INACTIVE') {
                throw new UnauthorizedException('Your organztion is inactive. Please contact system administrator.');
            }
        }

        // Store requested user info in global store
        this.cls.set('reqUser', user);
        return user; // Return the validated user data
    }
}

