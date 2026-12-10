// services.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, FindOperator, FindOptionsOrder, FindOptionsWhere, ILike, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { ServiceEntity } from './service.entity.js';

export type CreateServiceData = Pick<
  ServiceEntity,
  'name' | 'basePrice' | 'sessionMinutes'
> &
  Partial<
    Pick<ServiceEntity, 'thumbnailUrl' | 'capacity' | 'description'>
  >;

export type UpdateServiceData = Partial<CreateServiceData> &
  Partial<Pick<ServiceEntity, 'isActive'>>;

export interface FindServicesParams {
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  minSessionMinutes?: number;
  maxSessionMinutes?: number;
  // minCapacity?: number;
  page?: number; // bắt đầu từ 1
  limit?: number;
  sortBy?: 'createdAt' | 'name' | 'basePrice';
  sortDir?: 'ASC' | 'DESC';
  includeInactive?: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

@Injectable()
export class ServicesRepository {
  constructor(
    @InjectRepository(ServiceEntity)
    private readonly repo: Repository<ServiceEntity>,
  ) { }

  async create(data: CreateServiceData): Promise<ServiceEntity> {
    const entity = this.repo.create({ ...data, isActive: true });
    return this.repo.save(entity);
  }

  findById(id: string): Promise<ServiceEntity | null> {
    return this.repo.findOne({ where: { id } });
  }

  findByIds(ids: string[]): Promise<ServiceEntity[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.repo
      .createQueryBuilder('s')
      .where('s.id IN (:...ids)', { ids })
      .getMany();
  }

  async findAll(params: FindServicesParams = {}): Promise<Paginated<ServiceEntity>> {
    const page = Math.max(params.page ?? 1, 1);
    const limit = Math.min(Math.max(params.limit ?? 20, 1), 100);
    const sortBy = params.sortBy ?? 'createdAt';
    const sortDir = params.sortDir ?? 'DESC';

    // `id` làm tiêu chí phụ để thứ tự ổn định giữa các trang
    const order: FindOptionsOrder<ServiceEntity> = { [sortBy]: sortDir, id: 'ASC' };

    const where: FindOptionsWhere<ServiceEntity> = {};
    if (!params.includeInactive) where.isActive = true;

    const search = params.search?.trim();
    if (search) where.name = ILike(`%${this.escapeLike(search)}%`);

    const price = this.range(params.minPrice, params.maxPrice);
    if (price) where.basePrice = price;

    const session = this.range(params.minSessionMinutes, params.maxSessionMinutes);
    if (session) where.sessionMinutes = session;

    // if (params.minCapacity !== undefined) {
    //   where.capacity = MoreThanOrEqual(params.minCapacity);
    // }

    const [items, total] = await this.repo.findAndCount({
      where,
      order,
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items, total, page, limit };
  }

  findByName(name: string): Promise<ServiceEntity | null> {
    return this.repo.findOne({ where: { name } });
  }

  /** Trả về service sau khi cập nhật, hoặc null nếu không tồn tại. */
  async update(id: string, data: UpdateServiceData): Promise<ServiceEntity | null> {
    if (Object.keys(data).length > 0) {
      const result = await this.repo.update({ id }, data);
      if (!result.affected) return null;
    }
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repo.delete({ id });
    return (result.affected ?? 0) > 0;
  }

  exists(id: string): Promise<boolean> {
    return this.repo.exists({ where: { id } });
  }

  // Escape ký tự đặc biệt của LIKE để search "100%" không bị hiểu là wildcard
  private escapeLike(value: string): string {
    return value.replace(/[\\%_]/g, (c) => `\\${c}`);
  }

  private range(min?: number, max?: number): FindOperator<number> | undefined {
    if (min !== undefined && max !== undefined) return Between(min, max);
    if (min !== undefined) return MoreThanOrEqual(min);
    if (max !== undefined) return LessThanOrEqual(max);
    return undefined;
  }
}
