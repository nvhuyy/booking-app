import { BadRequestException, Injectable } from '@nestjs/common';
import { ServiceEntity } from './service.entity.js';
import { ServiceDto } from './dto/service.dto.js';
import { FindServicesQueryDto } from './dto/find-services-query.dto.js';
import { PaginatedServicesDto } from './dto/paginated-services.dto.js';
import { ServicesRepository } from './services.repository.js';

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
    description: entity.description
  };
}

@Injectable()
export class ServicesService {
  constructor(private readonly servicesRepository: ServicesRepository) { }

  async findAll(query: FindServicesQueryDto): Promise<PaginatedServicesDto> {
    this.assertRange('minPrice', query.minPrice, 'maxPrice', query.maxPrice);
    this.assertRange(
      'minSessionMinutes',
      query.minSessionMinutes,
      'maxSessionMinutes',
      query.maxSessionMinutes,
    );

    const { items, total, page, limit } = await this.servicesRepository.findAll(query);

    return {
      items: items.map(toServiceDto),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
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
