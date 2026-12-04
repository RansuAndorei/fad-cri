"use client";

import { useAuthListener } from "@/hooks/useAuthListener";
import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { ReactNode } from "react";
import ProgressBar from "./components/ProgressBar";

type Props = {
  children: ReactNode;
};

export function Providers({ children }: Props) {
  useAuthListener();
  return (
    <MantineProvider
      theme={{
        primaryColor: "dark",
        fontFamily: "CorporateAProRegular, sans-serif",
        components: {
          Button: { styles: { root: { fontWeight: 100, fontSize: 16 } } },
          NavLink: { styles: { label: { fontWeight: 100, fontSize: 16 } } },
          Radio: {
            styles: {
              radio: { cursor: "pointer" },
              label: { cursor: "pointer" },
              icon: { cursor: "pointer" },
            },
          },
          Checkbox: { styles: { input: { cursor: "pointer" } } },
        },
      }}
    >
      <ModalsProvider>
        <ProgressBar />
        <Notifications />
        {children}
      </ModalsProvider>
    </MantineProvider>
  );
}
