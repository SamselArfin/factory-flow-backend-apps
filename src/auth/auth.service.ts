import { Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  passwordHash: string;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly users = new Map<string, AuthUser>();

  constructor(
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async onModuleInit(): Promise<void> {
    const demoPasswordHash = await this.passwordHasher.hash('password123');
    this.users.set('admin@example.com', {
      id: 'user-1',
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'admin',
      passwordHash: demoPasswordHash,
    });
  }

  findById(id: string): Omit<AuthUser, 'passwordHash'> | undefined {
    for (const user of this.users.values()) {
      if (user.id === id) {
        const { passwordHash: _, ...publicUser } = user;
        return publicUser;
      }
    }
    return undefined;
  }

  async login(
    email: string,
    password: string,
  ): Promise<{ accessToken: string; refreshToken?: string; user: Omit<AuthUser, 'passwordHash'> }> {
    const found = this.users.get(email.toLowerCase());
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) {
      throw new UnauthorizedException('Invalid email or password');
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
