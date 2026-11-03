import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  DeepPartial,
  FindOptionsRelations,
  FindOptionsWhere,
  ObjectLiteral,
  QueryFailedError,
  Repository,
} from 'typeorm';

// Menerjemahkan error database menjadi response HTTP yang jelas
function handleDbError(error: unknown): never {
  if (error instanceof QueryFailedError) {
    const code = (error as { driverError?: { code?: string } }).driverError
      ?.code;
    if (code === '23505') throw new ConflictException('Data sudah ada (duplikat)');
    if (code === '23503')
      throw new BadRequestException(
        'Relasi tidak valid: data yang dirujuk tidak ada atau masih dipakai',
      );
  }
  throw error;
}

// Service dasar CRUD yang dipakai semua modul
export abstract class CrudService<T extends ObjectLiteral> {
  constructor(
    protected readonly repo: Repository<T>,
    protected readonly relations: FindOptionsRelations<T> = {},
  ) {}

  findAll(): Promise<T[]> {
    return this.repo.find({ relations: this.relations });
  }

  async findOne(id: string): Promise<T> {
    const entity = await this.repo.findOne({
      where: { id } as unknown as FindOptionsWhere<T>,
      relations: this.relations,
    });
    if (!entity) throw new NotFoundException('Data tidak ditemukan');
    return entity;
  }

  async create(dto: object): Promise<T> {
    try {
      const saved = await this.repo.save(this.repo.create(dto as DeepPartial<T>));
      return await this.findOne((saved as unknown as { id: string }).id);
    } catch (error) {
      handleDbError(error);
    }
  }

  async update(id: string, dto: object): Promise<T> {
    const entity = await this.findOne(id);
    try {
      await this.repo.save(Object.assign(entity, dto));
      return await this.findOne(id);
    } catch (error) {
      handleDbError(error);
    }
  }

  async remove(id: string): Promise<{ id: string }> {
    const entity = await this.findOne(id);
    try {
      // soft delete jika entity punya kolom deleted_at
      if (this.repo.metadata.deleteDateColumn) {
        await this.repo.softRemove(entity);
      } else {
        await this.repo.remove(entity);
      }
    } catch (error) {
      handleDbError(error);
    }
    return { id };
  }
}
