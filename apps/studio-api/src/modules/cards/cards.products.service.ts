import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { bearerOf } from '../session/session.public';
import { ProductKeyAdminRepository } from './cards.product-key.admin.repository';

/** The products that may connect, each by its secret key. */
@Injectable()
export class ProductsService {
  constructor(
    @Inject(ProductKeyAdminRepository) private readonly keys: ProductKeyAdminRepository,
  ) {}

  /** The product whose secret key this call carries. Any other text is refused, a person's token too. */
  async productOf(req: Request): Promise<string> {
    const key = bearerOf(req);
    const productId = key === null ? null : await this.keys.productOf(key);
    if (productId === null)
      throw new UnauthorizedException('This needs the secret key of a product.');
    return productId;
  }

  /** A new key of the product, which its first key makes. `addresses`: the websites that may show the studio. */
  addKey(name: string, addresses: readonly string[], now: Date): Promise<string> {
    const called = name.trim();
    if (called === '') throw new Error('Give the name of the product.');
    return this.keys.addKey(
      called,
      addresses.map((address) => new URL(address).origin),
      now,
    );
  }
}
