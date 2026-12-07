import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

describe('ProductsService', () => {
  let service: ProductsService;
  const prismaMock = {
    category: {
      findUnique: vi.fn(async () => null),
    },
    product: {
      findUnique: vi.fn(async () => ({ id: 'product-id', sku: 'product-sku' })),
      create: vi.fn(),
      update: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('rejects product creation when the category does not exist', async () => {
    await expect(
      service.create({
        name: 'Test product',
        price: 10,
        stock: 1,
        sku: 'TEST-SKU',
        categoryId: 'missing-category',
      }),
    ).rejects.toThrow('Category not found');

    expect(prismaMock.product.create).not.toHaveBeenCalled();
  });

  it('rejects product updates that reference a missing category', async () => {
    await expect(
      service.update('product-id', { categoryId: 'missing-category' }),
    ).rejects.toThrow('Category not found');

    expect(prismaMock.product.update).not.toHaveBeenCalled();
  });
});
