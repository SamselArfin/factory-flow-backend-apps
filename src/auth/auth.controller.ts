import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser, Public } from '@nestjs/authentication';
import { z } from 'zod';
import { AuthService, type AuthUser } from './auth.service.js';

const loginSchema = z.object({
  email: z.string().email().default('admin@example.com'),
  password: z.string().min(6).default('password123'),
});

type LoginInput = z.infer<typeof loginSchema>;

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email', example: 'admin@example.com' },
        password: { type: 'string', minLength: 6, example: 'password123' },
      },
    },
  })
  @ApiOkResponse({ description: 'Returns JWT access token and user info' })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  login(@Body({ schema: loginSchema }) body: LoginInput) {
    return this.authService.login(body.email, body.password);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the currently authenticated user' })
  @ApiOkResponse({ description: 'Current user profile' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid bearer token' })
  me(@CurrentUser() user: Omit<AuthUser, 'passwordHash'>) {
    return user;
  }
}
