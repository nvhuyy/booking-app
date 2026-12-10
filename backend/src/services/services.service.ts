import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ServiceEntity } from './service.entity.js';
import { ServiceDto } from './dto/service.dto.js';
import { CreateServiceDto } from './dto/create-service.dto.js';
import { FindServicesQueryDto } from './dto/find-services-query.dto.js';
import { PaginatedServicesDto } from './dto/paginated-services.dto.js';
import { ServicesRepository } from './services.repository.js';
import { UpdateServiceDto } from './dto/update-service.dto.js';
import { isPostgresForeignKeyViolation } from '../database/postgres-errors.js';

// Gom việc map entity -> DTO vào một chỗ, sau này tách view theo role chỉ cần sửa ở đây
function toServiceDto(entity: ServiceEntity): ServiceDto {
  return {
    id: entity.id,
    thumbnailUrl: entity.thumbnailUrl,
    name: entity.name,
    basePrice: entity.basePrice,
    sessionMinutes: entity.sessionMinutes,
    capacity: entity.capacity,
    createdAt: entity.createdAt,
    description: entity.description,
    isActive: entity.isActive,
  };
}

@Injectable()
export class ServicesService {
  constructor(private readonly servicesRepository: ServicesRepository) { }

  async findAll(
    query: FindServicesQueryDto,
    includeInactive = false,
  ): Promise<PaginatedServicesDto> {
    this.assertRange('minPrice', query.minPrice, 'maxPrice', query.maxPrice);
    this.assertRange(
      'minSessionMinutes',
      query.minSessionMinutes,
      'maxSessionMinutes',
      query.maxSessionMinutes,
    );

    const { items, total, page, limit } = await this.servicesRepository.findAll({
      ...query,
      includeInactive,
    });

    return {
      items: items.map(toServiceDto),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(dto: CreateServiceDto): Promise<ServiceDto> {
    return toServiceDto(await this.servicesRepository.create(dto));
  }

  async update(id: string, dto: UpdateServiceDto): Promise<ServiceDto> {
    const service = await this.servicesRepository.update(id, dto);
    if (!service) {
      throw new NotFoundException('Không tìm thấy dịch vụ');
    }
    return toServiceDto(service);
  }

  async setActive(id: string, isActive: boolean): Promise<ServiceDto> {
    const service = await this.servicesRepository.update(id, { isActive });
    if (!service) {
      throw new NotFoundException('Không tìm thấy dịch vụ');
    }
    return toServiceDto(service);
  }

  async delete(id: string): Promise<void> {
    try {
      const deleted = await this.servicesRepository.delete(id);
      if (!deleted) {
        throw new NotFoundException('Không tìm thấy dịch vụ');
      }
    } catch (error) {
      if (isPostgresForeignKeyViolation(error)) {
        throw new ConflictException(
          'Không thể xóa dịch vụ vì vẫn còn lịch đặt liên quan.',
        );
      }
      throw error;
    }
  }

  private assertRange(
    minName: string,
    min: number | undefined,
    maxName: string,
    max: number | undefined,
  ): void {
    if (min !== undefined && max !== undefined && min > max) {
      throw new BadRequestException(`${minName} không được lớn hơn ${maxName}`);
    }
  }
}
