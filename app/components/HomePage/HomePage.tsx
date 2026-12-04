import { Container } from "@mantine/core";
import type { ReactNode } from "react";
import CarouselSection from "./CarouselSection/CarouselSection";
import DetailsSection from "./DetailsSection/DetailsSection";
import DividerSection from "./DividerSection/DividerSection";
import HeroSection from "./HeroSection/HeroSection";
import ServicesSection from "./ServicesSection/ServicesSection";
import TestimonialsSection from "./TestimonialsSection/TestimonialsSection";

type Props = {
  serviceLabels: ReactNode;
};

const HomePage = ({ serviceLabels }: Props) => {
  return (
    <Container fluid px={0}>
      <HeroSection />
      <ServicesSection serviceLabels={serviceLabels} />
      <DividerSection />
      <CarouselSection />
      <TestimonialsSection />
      <DetailsSection />
    </Container>
  );
};

export default HomePage;
