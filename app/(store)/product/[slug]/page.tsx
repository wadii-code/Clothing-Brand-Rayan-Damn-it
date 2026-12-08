import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ProductCard } from "@/components/product/product-card";
import { ProductDetail } from "@/components/product/product-detail";
import { formatPrice } from "@/lib/format";
import { getProductBySlug, getProducts } from "@/lib/products";
import { breadcrumbJsonLd, pageSeo, productJsonLd, productPath } from "@/lib/seo";
import { productExtraImages, site } from "@/lib/site";

export const revalidate = 60;

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata(props: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Not found" };
  const description = product.description ?? `${product.name} — ${formatPrice(product.price)}. Free delivery, cash on delivery.`;
  return {
    title: product.name,
    description,
    ...pageSeo({
      title: `${product.name} — ${site.name}`,
      description,
      path: productPath(product),
      images: [{ url: product.mainImage, alt: product.name }],
    }),
  };
}

const DETAILS = [
  {
    title: "Payment",
    body: "Cash on delivery only. No card, no account. You pay the courier when the package is in your hands.",
  },
  {
    title: "Delivery",
    body: "Free on every order. After you order we call you to confirm your size and address, then your piece ships straight to your door.",
  },
  {
    title: "Fit",
    body: "Cut oversized on purpose. Between two sizes? Take the smaller one for a cleaner silhouette, the larger one for a heavier drape.",
  },
];

export default async function ProductPage(props: PageProps<"/product/[slug]">) {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const related = (await getProducts()).filter((p) => p.id !== product.id).slice(0, 4);
  const images = [product.mainImage, product.hoverImage, ...(productExtraImages[product.slug] ?? [])].filter(
    (src, i, all): src is string => Boolean(src) && all.indexOf(src) === i,
  );

  return (
    <>
      <ProductDetail product={product} images={images} details={DETAILS} />

      {related.length > 0 && (
        <section className="mx-auto max-w-[1800px] border-t border-white/10 px-4 py-24 md:px-8">
          <h2 className="font-display text-5xl uppercase md:text-7xl">
            Complete <span className="text-outline">the fit</span>
          </h2>
          <div className="mt-12 grid grid-cols-2 items-end gap-x-3 gap-y-12 md:gap-x-6 lg:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} sizes="(min-width: 1024px) 25vw, 50vw" />
            ))}
          </div>
        </section>
      )}

      <JsonLd
        data={[
          productJsonLd(product),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Shop", path: "/shop" },
            { name: product.name, path: productPath(product) },
          ]),
        ]}
      />
    </>
  );
}
