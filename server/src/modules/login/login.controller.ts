import { LoginService } from './login.service';
import { Controller, HttpCode, Post, Request } from '@nestjs/common';
import { RequestX, Sanitize } from '~/common';
import { LoginDto } from './dto/login.dto';

@Controller('login')
export class LoginController {
    constructor(private readonly loginService: LoginService) {}

    @HttpCode(200)
    @Post('check')
    @Sanitize(LoginDto)
    async checkLogin(@Request() req: RequestX) {
        return this.loginService.checkLogin(req.payload);
    }
}
