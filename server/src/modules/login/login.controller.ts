import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { LoginService } from './login.service';

@Controller('login')
export class LoginController {
    constructor(private readonly loginService: LoginService) {}

    @HttpCode(200)
    @Post('check')
    async checkLogin(@Body() body: any) {
        // Validate the input using Zod
        const validatedData = LoginDto.parse(body);
        return this.loginService.checkLogin();
    }
}
