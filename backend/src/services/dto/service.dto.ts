import { ApiProperty } from '@nestjs/swagger';

export class ServiceDto { // TODO: tách thành các view theo role
  id: string;
  thumbnailUrl: string | null;
  name: string;
  basePrice: number;
  sessionMinutes: number;
  createdAt: Date;
  capacity: number;
  description: string | null;
  @ApiProperty()
  isActive: boolean;
}
