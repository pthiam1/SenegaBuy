import {
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, Min } from 'class-validator';
import { PrismaModule } from '../../prisma/prisma.module';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';

class CartItemDto {
  @IsNotEmpty()
  productId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}

@Injectable()
class CartsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateCart(userId: string) {
    return this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
      include: { items: { include: { product: { include: { images: true } } } } },
    });
  }

  async get(userId: string) {
    return this.getOrCreateCart(userId);
  }

  async addItem(userId: string, dto: CartItemDto) {
    const cart = await this.getOrCreateCart(userId);
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product) {
      throw new Error('Produit introuvable');
    }

    return this.prisma.cartItem.upsert({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId: dto.productId,
        },
      },
      update: {
        quantity: dto.quantity,
        unitAmount: product.priceAmount,
      },
      create: {
        cartId: cart.id,
        productId: dto.productId,
        quantity: dto.quantity,
        unitAmount: product.priceAmount,
      },
    });
  }

  async updateItem(userId: string, productId: string, quantity: number) {
    const cart = await this.getOrCreateCart(userId);
    return this.prisma.cartItem.update({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
      data: { quantity },
    });
  }

  async removeItem(userId: string, productId: string) {
    const cart = await this.getOrCreateCart(userId);
    return this.prisma.cartItem.delete({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });
  }
}

@Controller('cart')
@ApiTags('cart')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
class CartsController {
  constructor(private readonly cartsService: CartsService) {}

  @Get()
  @ApiOperation({ summary: 'Recuperer mon panier' })
  get(@CurrentUser() user: AuthenticatedUser) {
    return this.cartsService.get(user.userId);
  }

  @Post('items')
  @ApiOperation({ summary: 'Ajouter un article au panier' })
  addItem(@CurrentUser() user: AuthenticatedUser, @Body() dto: CartItemDto) {
    return this.cartsService.addItem(user.userId, dto);
  }

  @Patch('items/:productId')
  @ApiOperation({ summary: 'Mettre a jour la quantite d un article' })
  updateItem(@CurrentUser() user: AuthenticatedUser, @Param('productId') productId: string, @Body() dto: CartItemDto) {
    return this.cartsService.updateItem(user.userId, productId, dto.quantity);
  }

  @Delete('items/:productId')
  @ApiOperation({ summary: 'Retirer un article du panier' })
  removeItem(@CurrentUser() user: AuthenticatedUser, @Param('productId') productId: string) {
    return this.cartsService.removeItem(user.userId, productId);
  }
}

@Module({
  imports: [PrismaModule],
  controllers: [CartsController],
  providers: [CartsService],
  exports: [CartsService],
})
export class CartsModule {}
