import { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  PRODUCTS,
  getProductBySlug,
  getRelatedProducts,
} from "@/lib/data/products";
import ProductDetailsView from "@/components/product/ProductDetailsView";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return PRODUCTS.map((product) => ({
    slug: product.id,
  }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    return {
      title: "صنف غير موجود — متجر DR's Coffee",
      description: "عذراً، لم يتم العثور على صنف القهوة المطلوب في المتجر.",
    };
  }

  return {
    title: `${product.name_ar} (${product.name_en}) — متجر DR's Coffee`,
    description: `${product.description_ar} متوفر بأوزان متعددة (250g، 500g، 1kg) مع طحن مخصص عند الطلب في محمصة DR's Coffee بمدينة السادات.`,
    openGraph: {
      title: `${product.name_ar} — DR's Coffee`,
      description: product.description_ar,
      images: [
        {
          url: product.image,
          width: 800,
          height: 600,
          alt: product.name_ar,
        },
      ],
      locale: "ar_EG",
      type: "website",
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = getRelatedProducts(product.id, 3);

  return (
    <ProductDetailsView
      product={product}
      relatedProducts={relatedProducts}
    />
  );
}
