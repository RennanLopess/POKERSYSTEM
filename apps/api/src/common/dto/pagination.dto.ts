import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, type PaginatedResult } from '@stackhouse/shared-types';

/** Query padrao de listagem. Toda listagem paginada da API estende esta classe. */
export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'A pagina deve ser um numero inteiro.' })
  @Min(1, { message: 'A pagina minima e 1.' })
  page: number = 1;

  @ApiPropertyOptional({ default: DEFAULT_PAGE_SIZE, maximum: MAX_PAGE_SIZE })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'A quantidade por pagina deve ser um numero inteiro.' })
  @Min(1, { message: 'A quantidade minima por pagina e 1.' })
  @Max(MAX_PAGE_SIZE, { message: `A quantidade maxima por pagina e ${MAX_PAGE_SIZE}.` })
  perPage: number = DEFAULT_PAGE_SIZE;

  @ApiPropertyOptional({ description: 'Campo usado na ordenacao.' })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'], { message: 'A ordenacao deve ser "asc" ou "desc".' })
  sortOrder: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ description: 'Busca textual livre.' })
  @IsOptional()
  @IsString()
  search?: string;

  get skip(): number {
    return (this.page - 1) * this.perPage;
  }

  get take(): number {
    return this.perPage;
  }
}

/** Monta o envelope de resposta paginada. */
export function paginate<T>(
  data: T[],
  total: number,
  query: PaginationQueryDto,
): PaginatedResult<T> {
  const totalPages = Math.max(1, Math.ceil(total / query.perPage));
  return {
    data,
    meta: {
      page: query.page,
      perPage: query.perPage,
      total,
      totalPages,
      hasNext: query.page < totalPages,
      hasPrevious: query.page > 1,
    },
  };
}
