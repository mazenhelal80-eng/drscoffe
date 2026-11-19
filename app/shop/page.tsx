import type { Metadata } from "next";
import ShopCatalog from "@/components/shop/ShopCatalog";

export const metadata: Metadata = {
  title: "قائمة القهوة — متجر DR's Coffee | تشكيلة حبوب وخلطات القهوة الفاخرة",
  description:
    "تصفح قائمة قهوة DR's Coffee في مدينة السادات. حبوب أرابيكا نقية، خلطات إسبريسو حصرية، وقهوة تركي فاخرة مع أوزان متعددة (250g، 500g، 1kg) وطحن مخصص عند الطلب.",
  openGraph: {
    title: "متجر DR's Coffee — حبوب وخلطات القهوة المختصة",
    description:
      "حبوب بن فاخرة، توليفات كافيين ومحاصيل أحادية المصدر في مدينة السادات.",
    locale: "ar_EG",
    type: "website",
  },
};

export default function ShopPage() {
  return <ShopCatalog />;
}
