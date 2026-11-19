import HeroSection from "@/components/home/HeroSection";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import CoffeeQuality from "@/components/home/CoffeeQuality";
import BrandStory from "@/components/home/BrandStory";
import WholesaleCta from "@/components/home/WholesaleCta";
import DeliveryCta from "@/components/home/DeliveryCta";

export default function HomePage() {
  return (
    <>
      {/* 1. Cinematic Hero Section */}
      <HeroSection />

      {/* 2. Curated Featured Coffee Products */}
      <FeaturedProducts />

      {/* 3. Coffee Quality & Craft Standards */}
      <CoffeeQuality />

      {/* 4. Brand Heritage & Story in Sadat City */}
      <BrandStory />

      {/* 5. Wholesale & B2B Solutions */}
      <WholesaleCta />

      {/* 6. Local Home Delivery CTA */}
      <DeliveryCta />
    </>
  );
}
