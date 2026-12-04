import ClientLink from "@/app/components/ClientLink";
import { Button, Container, Group, Stack, Text, Title } from "@mantine/core";
import Image from "next/image";
import classes from "./HeroSection.module.css";

export default function HeroSection() {
  return (
    <section className={classes.hero}>
      <Image
        src="/images/background.jpeg"
        alt=""
        fill
        preload
        sizes="100vw"
        className={classes.image}
      />
      <Container size="lg" className={classes.content}>
        <Stack gap="lg" maw={600}>
          <Title order={1} className={classes.title}>
            Nail care, extensions, and lash lifts
          </Title>
          <Text size="lg">Find your next manicure, pedicure, or nail set at Fad Cri.</Text>
          <Group gap="sm">
            <Button
              component={ClientLink}
              href="/user/booking-info"
              className={classes.book}
              size="md"
            >
              Book an appointment
            </Button>
            <Button
              component={ClientLink}
              href="/services"
              variant="outline"
              color="white"
              size="md"
            >
              View services
            </Button>
          </Group>
        </Stack>
      </Container>
    </section>
  );
}
