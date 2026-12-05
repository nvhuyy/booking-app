import { Controller, Get, Query } from '@nestjs/common';
import { ServicesService } from './services.service.js';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FindServicesQueryDto } from './dto/find-services-query.dto.js';
import { PaginatedServicesDto } from './dto/paginated-services.dto.js';
import { Public } from '@nestjs/authentication';

@ApiTags('services')
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) { }

  @Get()
  @Public()
  @ApiOperation({ operationId: 'listServices', summary: 'Danh sách dịch vụ (phân trang, lọc)' })
  @ApiOkResponse({ type: PaginatedServicesDto })
  findAll(@Query() query: FindServicesQueryDto): Promise<PaginatedServicesDto> {
    return this.servicesService.findAll(query);
  }
}
