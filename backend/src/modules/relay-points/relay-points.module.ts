import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { Role } from '@prisma/client';
import { PrismaModule } from '../../prisma/prisma.module';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

class RelayPointDto {
  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsNotEmpty()
  @IsString()
  city!: string;

  @IsNotEmpty()
  @IsString()
  address!: string;

  @IsNotEmpty()
  @IsString()
  phone!: string;
}

@Injectable()
class RelayPointsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.relayPoint.findMany({ where: { isActive: true }, orderBy: { city: 'asc' } });
  }

  create(dto: RelayPointDto) {
    return this.prisma.relayPoint.create({ data: dto });
  }
}

@Controller('relay-points')
@ApiTags('relay-points')
class RelayPointsController {
  constructor(private readonly relayPointsService: RelayPointsService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les points relais actifs' })
  list() {
    return this.relayPointsService.list();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Creer un point relais' })
  create(@Body() dto: RelayPointDto) {
    return this.relayPointsService.create(dto);
  }
}

@Module({
  imports: [PrismaModule],
  controllers: [RelayPointsController],
  providers: [RelayPointsService, RolesGuard],
})
export class RelayPointsModule {}
