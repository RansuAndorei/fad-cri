"use client";

import { HELP_TAB_LIST, LOGO_DARK, LOGO_LIGHT, TAB_LIST } from "@/utils/constants";
import { ScheduleRangeType } from "@/utils/types";
import {
  ActionIcon,
  Box,
  Container,
  Divider,
  Flex,
  Group,
  NavLink,
  Stack,
  Title,
  UnstyledButton,
  useMantineColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { IconBrandFacebook, IconBrandGmail, IconBrandInstagram } from "@tabler/icons-react";
import { startCase, toLower } from "lodash";
import Image from "next/image";
import Link from "next/link";
import classes from "./Footer.module.css";
import Hours from "./Hours";
import Location from "./Location";

type Props = {
  scheduleList: ScheduleRangeType[];
  specificAddress: string;
  pinLocation: string;
  email: string;
};

const Footer = ({ scheduleList, specificAddress, pinLocation, email }: Props) => {
  const { colorScheme } = useMantineColorScheme();
  const isDark = colorScheme === "dark";
  const theme = useMantineTheme();

  return (
    <Box className={classes.footer} style={{ backgroundColor: theme.colors.gray[isDark ? 9 : 0] }}>
      <Box mx="auto" w="100%" maw={1600}>
        <Flex justify="space-between" p="xl" gap="xl" wrap="wrap">
          <Stack style={{ flex: 1 }} gap="xs">
            <Title order={4}>Fad Cri</Title>
            <Stack gap={0}>
              {TAB_LIST.map(({ label, icon }) => {
                const path = toLower(label) === "home" ? "/" : `/${label.split(" ").join("-")}`;
                return (
                  <NavLink
                    key={label}
                    component={Link}
                    href={path}
                    label={startCase(label)}
                    leftSection={icon}
                  />
                );
              })}
            </Stack>
          </Stack>
          <Stack style={{ flex: 1 }} gap="xs">
            <Title order={4}>Help</Title>
            <Stack gap={0}>
              {HELP_TAB_LIST.map(({ label, icon }) => {
                const formattedLabel = label === "faqs" ? "FAQs" : startCase(label);
                const path = `/${label.split(" ").join("-")}`;
                return (
                  <NavLink
                    key={label}
                    component={Link}
                    href={path}
                    label={formattedLabel}
                    leftSection={icon}
                  />
                );
              })}
            </Stack>
          </Stack>
          {scheduleList.length > 0 && <Hours scheduleList={scheduleList} />}
          {specificAddress && (
            <Location specificAddress={specificAddress} pinLocation={pinLocation} />
          )}
        </Flex>
      </Box>

      <Divider size="sm" />
      <Container className={classes.inner}>
        <UnstyledButton component={Link} href="/" className={classes.logo}>
          <Image
            alt="logo"
            src={isDark ? LOGO_DARK : LOGO_LIGHT}
            priority
            width={100}
            height={21}
          />
        </UnstyledButton>
        <Group gap={0} className={classes.links} justify="flex-end" wrap="nowrap">
          <ActionIcon
            aria-label="Fad Cri on Facebook"
            size="lg"
            color="gray"
            variant="subtle"
            onClick={() => {
              window.open("https://www.facebook.com/fad.cri", "_blank");
            }}
          >
            <IconBrandFacebook size={18} stroke={1.5} />
          </ActionIcon>
          <ActionIcon
            aria-label="Fad Cri on Instagram"
            size="lg"
            color="gray"
            variant="subtle"
            onClick={() => {
              window.open("https://www.instagram.com/fad_cri", "_blank");
            }}
          >
            <IconBrandInstagram size={18} stroke={1.5} />
          </ActionIcon>
          {email && (
            <ActionIcon
              aria-label="Email Fad Cri"
              size="lg"
              color="gray"
              variant="subtle"
              onClick={() => {
                window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${email}`, "_blank");
              }}
            >
              <IconBrandGmail size={18} stroke={1.5} />
            </ActionIcon>
          )}
        </Group>
      </Container>
    </Box>
  );
};

export default Footer;
