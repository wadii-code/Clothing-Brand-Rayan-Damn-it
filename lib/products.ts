import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { getSupabaseAdmin } from "./supabase/server";
import { DEMO_PRODUCTS } from "./demo-products";
import { PACK_CATEGORY } from "./pack";
import type { Product } from "./types";

const PRODUCT_COLUMNS = "id, slug, name, description, price, main_image, hover_image, category, sizes";
// Optional column: only selected if the database has been migrated (see supabase/add-rack-image.sql).
const PRODUCT_COLUMNS_WITH_RACK = `${PRODUCT_COLUMNS}, rack_image`;

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number | string;
  main_image: string;
  hover_image: string | null;
  rack_image?: string | null;
  category: string;
  sizes: string[] | null;
};

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    mainImage: row.main_image,
    hoverImage: row.hover_image,
    rackImage: row.rack_image ?? null,
    category: row.category,
    sizes: row.sizes ?? [],
  };
}

// Every listing (grid, slider, shop) reads pack → hoodie → pants whatever the insert dates;
// other categories follow, oldest first (sort() is stable).
const CATEGORY_ORDER = [PACK_CATEGORY, "hoodies", "pants"];
const categoryRank = (product: Product) => {
  const rank = CATEGORY_ORDER.indexOf(product.category);
  return rank === -1 ? CATEGORY_ORDER.length : rank;
};
const sortForDrop = (products: Product[]) => products.sort((a, b) => categoryRank(a) - categoryRank(b));

let warned = false;
function warnDemoMode() {
  if (warned) return;
  warned = true;
  console.warn("[skiro] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — serving demo products.");
}

// Shared by every page and request for 60s (the pages' ISR window), so a burst of regenerations
// costs a single database round trip. Refresh on demand with revalidateTag(PRODUCTS_TAG, "max").
export const PRODUCTS_TAG = "products";

const fetchProducts = unstable_cache(
  async (): Promise<Product[]> => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      warnDemoMode();
      return DEMO_PRODUCTS;
    }

    // Try the optional rack_image column first; databases that haven't run the migration get the
    // base columns so the storefront keeps working unchanged.
    let result = await supabase
      .from("products")
      .select(PRODUCT_COLUMNS_WITH_RACK)
      .order("created_at", { ascending: true });

    if (result.error) {
      result = (await supabase
        .from("products")
        .select(PRODUCT_COLUMNS)
        .order("created_at", { ascending: true })) as unknown as typeof result;
    }

    if (result.error) throw new Error(`Failed to load products: ${result.error.message}`);
    return sortForDrop((result.data as ProductRow[]).map(toProduct));
  },
  [PRODUCTS_TAG],
  { revalidate: 60, tags: [PRODUCTS_TAG] },
);

export const getProducts = cache(() => fetchProducts());

// Product pages need the full catalog anyway (related pieces), so look the slug up in it
// instead of paying for a second query.
export async function getProductBySlug(slug: string): Promise<Product | null> {
  const products = await getProducts();
  return products.find((p) => p.slug === slug) ?? null;
}
