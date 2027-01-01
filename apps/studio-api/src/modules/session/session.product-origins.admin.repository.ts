import { Inject, Injectable } from '@nestjs/common';
import { type Db, product } from '@raylinea/db/studio';
import { ADMIN_DB } from '@raylinea/server/db/admin.token';

/** The websites of every product that connects. A product is above all companies, so the admin path reads it. */
@Injectable()
export class ProductOriginsAdminRepository {
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async all(): Promise<string[]> {
    const rows = await this.db.select({ origins: product.origins }).from(product);
    return [...new Set(rows.flatMap(({ origins }) => origins))].sort();
  }
}
