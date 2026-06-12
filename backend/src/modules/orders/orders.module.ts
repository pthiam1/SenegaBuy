import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PrismaModule } from '../../prisma/prisma.module';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { OrderStatus, Role } from '@prisma/client';

class CreateOrderDto {
  @IsOptional()
  @IsString()
  relayPointId?: string;

  @IsOptional()
  @IsString()
  note?: string;
}

class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status!: OrderStatus;
}

@Injectable()
class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async createFromCart(userId: string, dto: CreateOrderDto) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });

    if (!cart || cart.items.length === 0) {
      throw new Error('Panier vide');
    }

    const totalAmount = cart.items.reduce((sum, item) => sum + item.unitAmount * item.quantity, 0);
    const deliveryFeeAmount = cart.items.reduce((sum, item) => sum + item.product.deliveryFeeAmount, 0);

    return this.prisma.order.create({
      data: {
        userId,
        relayPointId: dto.relayPointId,
        note: dto.note,
        totalAmount: totalAmount + deliveryFeeAmount,
        deliveryFeeAmount,
        items: {
          create: cart.items.map((item) => ({
            productId: item.productId,
            productName: item.product.name,
            unitAmount: item.unitAmount,
            quantity: item.quantity,
            totalAmount: item.unitAmount * item.quantity,
          })),
        },
        shipment: {
          create: {
            trackingCode: `SB-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            relayPointId: dto.relayPointId,
          },
        },
      },
      include: { items: true, shipment: true, relayPoint: true },
    });
  }

  listMine(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      include: { items: true, payments: true, shipment: true, relayPoint: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  getOne(userId: string, id: string) {
    return this.prisma.order.findFirst({
      where: { id, userId },
      include: { items: true, payments: true, shipment: true, relayPoint: true },
    });
  }

  updateStatus(id: string, status: OrderStatus) {
    return this.prisma.order.update({
      where: { id },
      data: { status },
    });
  }
}

@Controller('orders')
@ApiTags('orders')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Creer une commande depuis le panier' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateOrderDto) {
    return this.ordersService.createFromCart(user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lister mes commandes' })
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.listMine(user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consulter une commande' })
  getOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.ordersService.getOne(user.userId, id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Mettre a jour le statut d une commande' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(id, dto.status);
  }
}

@Module({
  imports: [PrismaModule],
  controllers: [OrdersController],
  providers: [OrdersService, RolesGuard],
  exports: [OrdersService],
})
export class OrdersModule {}
