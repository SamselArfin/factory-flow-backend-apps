import { Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';

export interface AuthUser {
  id: string;
  operatorId: string;
  email: string;
  name: string;
  role: string;
  passwordHash: string;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly usersByOperatorId = new Map<string, AuthUser>();

  constructor(
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async onModuleInit(): Promise<void> {
    const demoPasswordHash = await this.passwordHasher.hash('password123');
    const adminUser: AuthUser = {
      id: 'user-1',
      operatorId: 'OP-104',
      email: 'admin@example.com',
      name: 'Operator 104 (Admin)',
      role: 'admin',
      passwordHash: demoPasswordHash,
    };
    this.usersByOperatorId.set(adminUser.operatorId.toUpperCase(), adminUser);
  }

  findById(id: string): Omit<AuthUser, 'passwordHash'> | undefined {
    for (const user of this.usersByOperatorId.values()) {
      if (user.id === id) {
        const { passwordHash: _, ...publicUser } = user;
        return publicUser;
      }
    }
    return undefined;
  }

  async login(
    operatorId: string,
    password: string,
  ): Promise<{ accessToken: string; refreshToken?: string; user: Omit<AuthUser, 'passwordHash'> }> {
    const key = operatorId.trim().toUpperCase();
    const found =
      this.usersByOperatorId.get(key) ??
      Array.from(this.usersByOperatorId.values()).find(
        (u) => u.email.toLowerCase() === operatorId.trim().toLowerCase(),
      );

    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) {
      throw new UnauthorizedException('Invalid Operator ID or Passcode');
    }

    const tokens = await this.tokenService.issue(found.id);
    const { passwordHash: _, ...publicUser } = found;

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: publicUser,
    };
  }
}
