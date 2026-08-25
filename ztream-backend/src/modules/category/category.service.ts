import { Category } from '@/prisma/generated';
import { PrismaService } from '@/src/core/prisma/prisma.service';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CategoryService {
  public constructor(private readonly prismaService: PrismaService) {}

  public async findAll(): Promise<Category[]> {
    return await this.prismaService.category.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        streams: {
          include: {
            category: true,
            user: true,
          },
        },
      },
    });
  }

  public async findRandom(): Promise<Category[]> {
    const total = await this.prismaService.category.count();

    const randomIndexes = new Set<number>();

    while (randomIndexes.size < 7) {
      const randomIndex = Math.floor(Math.random() * total);
      randomIndexes.add(randomIndex);
    }

    const categories = await this.prismaService.category.findMany({
      include: {
        streams: {
          include: {
            category: true,
            user: true,
          },
        },
      },
      take: total,
      skip: 0,
    });

    return Array.from(randomIndexes).map((index) => categories[index]);
  }

  public async findBySlug(slug: string): Promise<Category | null> {
    const category = await this.prismaService.category.findUnique({
      where: {
        slug,
      },
      include: {
        streams: {
          include: {
            user: true,
            category: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`Category with slug "${slug}" not found`);
    }

    return category;
  }
}
