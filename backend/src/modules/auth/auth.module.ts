import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ApiBearerAuth, ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OtpPurpose, Role, User } from '@prisma/client';
import { hash, compare } from 'bcryptjs';
import { IsEmail, IsNotEmpty, IsOptional, Matches, MinLength } from 'class-validator';
import { randomInt } from 'crypto';
import { type SignOptions } from 'jsonwebtoken';
import { PrismaModule } from '../../prisma/prisma.module';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { JwtStrategy } from './jwt.strategy';

class RegisterDto {
  @IsNotEmpty()
  firstName!: string;

  @IsNotEmpty()
  lastName!: string;

  @Matches(/^\+?[0-9]{8,15}$/)
  phone!: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}

class RequestOtpDto {
  @Matches(/^\+?[0-9]{8,15}$/)
  phone!: string;
}

class VerifyOtpDto {
  @Matches(/^\+?[0-9]{8,15}$/)
  phone!: string;

  @MinLength(6)
  code!: string;
}

class RefreshDto {
  @IsNotEmpty()
  refreshToken!: string;
}

class UpdateProfileDto {
  @IsOptional()
  @IsNotEmpty()
  firstName?: string;

  @IsOptional()
  @IsNotEmpty()
  lastName?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}

type AuthResult = {
  accessToken: string;
  refreshToken: string;
  user: Pick<User, 'id' | 'firstName' | 'lastName' | 'phone' | 'email' | 'role'>;
};

@Injectable()
class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<{ message: string; otpSent: boolean }> {
    await this.prisma.user.upsert({
      where: { phone: dto.phone },
      update: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
      },
      create: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        email: dto.email,
        role: Role.USER,
      },
    });

    await this.issueOtp(dto.phone);
    return { message: 'OTP envoye', otpSent: true };
  }

  async requestOtp(dto: RequestOtpDto): Promise<{ message: string; otpSent: boolean }> {
    await this.issueOtp(dto.phone);
    return { message: 'OTP envoye', otpSent: true };
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<AuthResult> {
    const challenge = await this.prisma.otpChallenge.findFirst({
      where: {
        phone: dto.phone,
        purpose: OtpPurpose.AUTH,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!challenge) {
      throw new UnauthorizedException('OTP invalide');
    }

    if (challenge.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('OTP expire');
    }

    if (challenge.attempts >= 5) {
      throw new UnauthorizedException('Trop de tentatives');
    }

    const valid = await compare(dto.code, challenge.codeHash);
    if (!valid) {
      await this.prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('OTP invalide');
    }

    await this.prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });

    const user = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
    if (!user) {
      throw new UnauthorizedException('Compte introuvable');
    }

    return this.createAuthResult(user);
  }

  async refresh(dto: RefreshDto): Promise<AuthResult> {
    const refreshSecret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const payload = await this.jwtService.verifyAsync<{ sub: string }>(dto.refreshToken, {
      secret: refreshSecret,
    });

    const token = await this.prisma.refreshToken.findFirst({
      where: {
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!token || !(await compare(dto.refreshToken, token.tokenHash))) {
      throw new UnauthorizedException('Refresh token invalide');
    }

    await this.prisma.refreshToken.update({
      where: { id: token.id },
      data: { revokedAt: new Date() },
    });

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      throw new UnauthorizedException('Compte introuvable');
    }

    return this.createAuthResult(user);
  }

  async me(userId: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id: userId } });
  }

  async updateMe(userId: string, dto: UpdateProfileDto): Promise<User> {
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
    });
  }

  private async issueOtp(phone: string): Promise<void> {
    const code = String(randomInt(100000, 1000000));
    const codeHash = await hash(code, 10);
    const ttlMinutes = Number(this.configService.get('OTP_TTL_MINUTES') ?? 10);

    await this.prisma.otpChallenge.create({
      data: {
        phone,
        purpose: OtpPurpose.AUTH,
        codeHash,
        expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
      },
    });

    if (this.configService.get('OTP_DEBUG') === 'true' && this.configService.get('NODE_ENV') !== 'production') {
      console.log(`OTP debug ${phone}: ${code}`);
    }

    const user = await this.prisma.user.findUnique({ where: { phone } });
    if (user) {
      await this.prisma.otpChallenge.updateMany({
        where: { phone, consumedAt: null, userId: null },
        data: { userId: user.id },
      });
    }
  }

  private async createAuthResult(user: User): Promise<AuthResult> {
    const accessSecret = this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    const refreshSecret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const accessTtl = (this.configService.get<string>('JWT_ACCESS_TTL') ?? '15m') as SignOptions['expiresIn'];
    const refreshTtl = (this.configService.get<string>('JWT_REFRESH_TTL') ?? '30d') as SignOptions['expiresIn'];

    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, phone: user.phone, role: user.role },
      { secret: accessSecret, expiresIn: accessTtl },
    );
    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id },
      { secret: refreshSecret, expiresIn: refreshTtl },
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: await hash(refreshToken, 10),
        expiresAt: this.computeRefreshExpiry(refreshTtl),
      },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        email: user.email,
        role: user.role,
      },
    };
  }

  private computeRefreshExpiry(ttl: SignOptions['expiresIn']): Date {
    if (typeof ttl === 'number') {
      return new Date(Date.now() + ttl * 1000);
    }

    if (typeof ttl !== 'string') {
      return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }

    const match = /^([0-9]+)([smhd])$/i.exec(ttl);
    if (!match) {
      return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }

    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60_000,
      h: 3_600_000,
      d: 86_400_000,
    };

    return new Date(Date.now() + amount * multipliers[unit]);
  }
}

@Controller('auth')
@ApiTags('auth')
class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiBody({ type: RegisterDto })
  @ApiOperation({ summary: 'Creer un compte et envoyer un OTP' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('request-otp')
  @ApiOperation({ summary: 'Demander un nouvel OTP de connexion' })
  requestOtp(@Body() dto: RequestOtpDto) {
    return this.authService.requestOtp(dto);
  }

  @Post('verify-otp')
  @ApiOkResponse({ description: 'Retourne un access token et un refresh token' })
  @ApiOperation({ summary: 'Verifier un OTP et obtenir les jetons' })
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Renouveler les jetons d authentification' })
  refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Recuperer le profil authentifie' })
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.me(user.userId);
  }
}

@Module({
  imports: [PrismaModule, PassportModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
