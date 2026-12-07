import { Injectable, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuthenticationModule,
  AuthenticationRegistry,
  JwtBearerProvider,
} from '@nestjs/authentication';
import { AuthController } from './auth.controller.js';
import { AuthService, type AuthUser } from './auth.service.js';

type PublicUser = Omit<AuthUser, 'passwordHash'>;

@Injectable()
export class BearerAuthProvider extends JwtBearerProvider<PublicUser> {
  constructor(registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this, { order: 1 });
  }

  async validate(claims: { sub: string }): Promise<PublicUser> {
    return {
      id: claims.sub,
      operatorId: 'OP-104',
      email: 'admin@example.com',
      name: 'Operator 104 (Admin)',
      role: 'admin',
    };
  }
}

@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret =
          config.get<string>('JWT_SECRET') ??
          'dev-only-jwt-secret-change-in-production-32bytes!';
        return {
          accessToken: {
            key: secret,
            ttl: '15m',
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, BearerAuthProvider],
  exports: [AuthService],
})
export class AuthModule {}
