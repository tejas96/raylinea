import { Inject, Injectable } from '@nestjs/common';
import { type Db, product, productKey } from '@raylinea/db/studio';
import { hashSecret, randomSecret } from '@raylinea/server/auth/secrets';
import { ADMIN_DB } from '@raylinea/server/db/admin.token';
import { eq } from 'drizzle-orm';

/** The products that connect, and their secret keys, of which the studio keeps the hash alone. */
@Injectable()
export class ProductKeyAdminRepository {
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /** The product that a key belongs to; `null` for any other text. */
  async productOf(key: string): Promise<string | null> {
    const [row] = await this.db
      .select({ productId: productKey.productId })
      .from(productKey)
      .where(eq(productKey.keyHash, hashSecret(key)));
    return row?.productId ?? null;
  }

  /** A new key of the product, made on the first ask for its name. The key is in this answer alone. */
  async addKey(name: string, origins: readonly string[], now: Date): Promise<string> {
    const key = randomSecret();
    await this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(product)
        .values({ name, origins: [...origins], createdAt: now })
        .onConflictDoUpdate({
          target: product.name,
          // No address given: the product keeps those it has.
          set: origins.length === 0 ? { name } : { origins: [...origins] },
        })
        .returning({ id: product.id });
      if (row === undefined) throw new Error('product insert returned no row');
      await tx
        .insert(productKey)
        .values({ productId: row.id, keyHash: hashSecret(key), createdAt: now });
    });
    return key;
  }
}
