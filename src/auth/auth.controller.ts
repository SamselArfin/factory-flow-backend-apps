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
  operatorId: z.string().min(1).default('OP-104'),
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
  @ApiOperation({ summary: 'Sign in with Operator ID (or email) and passcode' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['operatorId', 'password'],
      properties: {
        operatorId: { type: 'string', example: 'OP-104' },
        password: { type: 'string', minLength: 6, example: 'password123' },
      },
    },
  })
  @ApiOkResponse({ description: 'Returns JWT access token, refresh token, and operator info' })
  @ApiUnauthorizedResponse({ description: 'Invalid Operator ID or Passcode' })
  login(@Body({ schema: loginSchema }) body: LoginInput) {
    return this.authService.login(body.operatorId, body.password);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the currently authenticated operator' })
  @ApiOkResponse({ description: 'Current operator profile' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid bearer token' })
  me(@CurrentUser() user: Omit<AuthUser, 'passwordHash'>) {
    return user;
  }
}
