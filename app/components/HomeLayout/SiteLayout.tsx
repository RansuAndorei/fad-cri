"use client";

import { Box, Flex } from "@mantine/core";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import classes from "./HomeLayout.module.css";

export default function SiteLayout({
  children,
  header,
  footer,
}: {
  children: ReactNode;
  header: ReactNode;
  footer: ReactNode;
}) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return children;

  return (
    <Flex direction="column" className={classes.container}>
      {header}
      <Box className={classes.main}>{children}</Box>
      {footer}
    </Flex>
  );
}
