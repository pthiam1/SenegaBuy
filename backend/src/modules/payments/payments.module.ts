import {
  Body,
  Controller,
  Injectable,
  Module,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { randomUUID } from 'crypto';
import { PaymentStatus } from '@prisma/client';
import { PrismaModule } from '../../prisma/prisma.module';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';

class InitiatePaymentDto {
  @IsNotEmpty()
  @IsString()
  orderId!: string;

  @IsNotEmpty()
  @IsString()
  provider!: string;
}

class PaymentWebhookDto {
  @IsNotEmpty()
  @IsString()
  reference!: string;

  @IsEnum(PaymentStatus)
  status!: PaymentStatus;
}

@Injectable()
class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async initiate(userId: string, dto: InitiatePaymentDto) {
    const order = await this.prisma.order.findFirst({ where: { id: dto.orderId, userId } });
    if (!order) {
      throw new Error('Commande introuvable');
    }

    return this.prisma.payment.create({
      data: {
        orderId: order.id,
        provider: dto.provider,
        reference: randomUUID(),
        amount: order.totalAmount,
      },
    });
  }

  async webhook(dto: PaymentWebhookDto) {
    const payment = await this.prisma.payment.findUnique({ where: { reference: dto.reference } });
    if (!payment) {
      throw new Error('Paiement introuvable');
    }

    return this.prisma.payment.update({
      where: { reference: dto.reference },
      data: { status: dto.status },
    });
  }
}

@Controller('payments')
@ApiTags('payments')
class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initier un paiement' })
  initiate(@CurrentUser() user: AuthenticatedUser, @Body() dto: InitiatePaymentDto) {
    return this.paymentsService.initiate(user.userId, dto);
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Recevoir une notification de paiement' })
  webhook(@Body() dto: PaymentWebhookDto) {
    return this.paymentsService.webhook(dto);
  }
}

@Module({
  imports: [PrismaModule],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
