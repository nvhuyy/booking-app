// dto/paginated-services.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { ServiceDto } from './service.dto.js';

export class PaginatedServicesDto {
  @ApiProperty({ type: () => [ServiceDto] })
  items: ServiceDto[];

  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() limit: number;
  @ApiProperty() totalPages: number;
}
