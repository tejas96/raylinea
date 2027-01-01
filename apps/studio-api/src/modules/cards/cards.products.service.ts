import { Inject, Injectable } from '@nestjs/common';
import { ProductKeyAdminRepository } from './cards.product-key.admin.repository';

/** The products that may connect, each by its secret key. */
@Injectable()
export class ProductsService {
  constructor(
    @Inject(ProductKeyAdminRepository) private readonly keys: ProductKeyAdminRepository,
  ) {}

  /** The product that holds this key; `null` for any other text. */
  productOf(key: string): Promise<string | null> {
    return this.keys.productOf(key);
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
