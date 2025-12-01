import { Injectable } from '@nestjs/common';

@Injectable()
export class LoginService {
    constructor() {}

    async checkLogin() {
        // Implement login check logic here
        return { message: 'Login successful' };
    }
    }
    