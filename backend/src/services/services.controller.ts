import {
  Body,
  Delete,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ServicesService } from './services.service.js';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { FindServicesQueryDto } from './dto/find-services-query.dto.js';
import { PaginatedServicesDto } from './dto/paginated-services.dto.js';
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { UsersPolicy } from '../users/users.policy.js';
import { CreateServiceDto } from './dto/create-service.dto.js';
import { UpdateServiceDto } from './dto/update-service.dto.js';
import { ServiceDto } from './dto/service.dto.js';
import { SetServiceActiveDto } from './dto/set-service-active.dto.js';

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

  @Get('manage')
  @Can(UsersPolicy, 'manage')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    operationId: 'listManagedServices',
    summary: 'Danh sách dịch vụ gồm cả dịch vụ vô hiệu hóa',
  })
  @ApiOkResponse({ type: PaginatedServicesDto })
  @ApiForbiddenResponse({ description: 'Chỉ ADMIN có thể truy cập.' })
  findAllForManagement(
    @Query() query: FindServicesQueryDto,
  ): Promise<PaginatedServicesDto> {
    return this.servicesService.findAll(query, true);
  }

  @Post()
  @Can(UsersPolicy, 'manage')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Tạo dịch vụ mới' })
  @ApiCreatedResponse({ type: ServiceDto })
  @ApiBadRequestResponse({ description: 'Dữ liệu dịch vụ không hợp lệ' })
  @ApiUnauthorizedResponse({ description: 'Thiếu hoặc sai access token' })
  @ApiForbiddenResponse({ description: 'Chỉ ADMIN có thể tạo dịch vụ' })
  create(@Body() dto: CreateServiceDto): Promise<ServiceDto> {
    return this.servicesService.create(dto);
  }

  @Patch(':id')
  @Can(UsersPolicy, 'manage')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Cập nhật dịch vụ' })
  @ApiOkResponse({ type: ServiceDto })
  @ApiBadRequestResponse({ description: 'Dữ liệu dịch vụ không hợp lệ' })
  @ApiNotFoundResponse({ description: 'Không tìm thấy dịch vụ' })
  @ApiUnauthorizedResponse({ description: 'Thiếu hoặc sai access token' })
  @ApiForbiddenResponse({ description: 'Chỉ ADMIN có thể cập nhật dịch vụ' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceDto,
  ): Promise<ServiceDto> {
    return this.servicesService.update(id, dto);
  }

  @Patch(':id/active')
  @Can(UsersPolicy, 'manage')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Bật hoặc vô hiệu hóa dịch vụ' })
  @ApiOkResponse({ type: ServiceDto })
  @ApiBadRequestResponse({ description: 'Trạng thái không hợp lệ' })
  @ApiNotFoundResponse({ description: 'Không tìm thấy dịch vụ' })
  @ApiUnauthorizedResponse({ description: 'Thiếu hoặc sai access token' })
  @ApiForbiddenResponse({ description: 'Chỉ ADMIN có thể quản lý dịch vụ' })
  setActive(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetServiceActiveDto,
  ): Promise<ServiceDto> {
    return this.servicesService.setActive(id, dto.isActive);
  }

  @Delete(':id')
  @HttpCode(204)
  @Can(UsersPolicy, 'manage')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Xóa vĩnh viễn dịch vụ' })
  @ApiNoContentResponse({ description: 'Đã xóa dịch vụ.' })
  @ApiConflictResponse({ description: 'Không thể xóa dịch vụ đang được lịch đặt tham chiếu.' })
  @ApiNotFoundResponse({ description: 'Không tìm thấy dịch vụ.' })
  @ApiForbiddenResponse({ description: 'Chỉ ADMIN có thể xóa dịch vụ.' })
  delete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.servicesService.delete(id);
  }
}
