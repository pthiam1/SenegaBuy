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
import { IsArray, IsBoolean, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { PrismaModule } from '../../prisma/prisma.module';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ProductStatus, Role } from '@prisma/client';

class ProductDto {
  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsNotEmpty()
  @IsString()
  slug!: string;

  @IsNotEmpty()
  @IsString()
  description!: string;

  @IsInt()
  @Min(0)
  priceAmount!: number;

  @IsInt()
  @Min(0)
  deliveryFeeAmount!: number;

  @IsInt()
  @Min(1)
  deliveryDays!: number;

  @IsNotEmpty()
  @IsString()
  categoryId!: string;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsOptional()
  @IsArray()
  imageUrls?: string[];
}

@Injectable()
class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.product.findMany({
      where: { status: ProductStatus.ACTIVE },
      include: { category: true, images: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  getOne(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      include: { category: true, images: true },
    });
  }

  create(dto: ProductDto) {
    const { imageUrls = [], ...data } = dto;
    return this.prisma.product.create({
      data: {
        ...data,
        status: dto.status ?? ProductStatus.DRAFT,
        images: {
          create: imageUrls.map((url, position) => ({ url, position })),
        },
      },
      include: { category: true, images: true },
    });
  }

  update(id: string, dto: Partial<ProductDto>) {
    const { imageUrls, ...data } = dto as ProductDto & { imageUrls?: string[] };
    return this.prisma.product.update({
      where: { id },
      data: {
        ...data,
        images: imageUrls
          ? {
              deleteMany: {},
              create: imageUrls.map((url, position) => ({ url, position })),
            }
          : undefined,
      },
      include: { category: true, images: true },
    });
  }

  remove(id: string) {
    return this.prisma.product.delete({ where: { id } });
  }
}

@Controller('products')
@ApiTags('products')
class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les produits actifs' })
  list() {
    return this.productsService.list();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consulter un produit' })
  getOne(@Param('id') id: string) {
    return this.productsService.getOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Creer un produit' })
  create(@Body() dto: ProductDto) {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Mettre a jour un produit' })
  update(@Param('id') id: string, @Body() dto: Partial<ProductDto>) {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Supprimer un produit' })
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}

@Module({
  imports: [PrismaModule],
  controllers: [ProductsController],
  providers: [ProductsService, RolesGuard],
  exports: [ProductsService],
})
export class ProductsModule {}
