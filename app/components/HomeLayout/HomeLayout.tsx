import { fetchHours, insertError } from "@/app/actions";
import { fetchSystemSettings } from "@/app/admin/settings/actions";
import { isAppError } from "@/utils/functions";
import { createSupabasePublicClient } from "@/utils/supabase/server";
import { SimpleGrid, Skeleton, Stack } from "@mantine/core";
import { after, connection } from "next/server";
import { Suspense } from "react";
import Footer from "../Footer/Footer";
import Header from "../Header/Header";
import { SkeletonStatus } from "../Skeletons/Skeletons";
import SiteLayout from "./SiteLayout";

type Props = {
  children?: React.ReactNode;
};

async function FooterWithSettings() {
  await connection();
  const supabaseClient = createSupabasePublicClient();

  const [hours, settings] = await Promise.allSettled([
    fetchHours(supabaseClient),
    fetchSystemSettings(supabaseClient, {
      keyList: ["SPECIFIC_ADDRESS", "PIN_LOCATION", "EMAIL"],
    }),
  ]);
  for (const result of [hours, settings]) {
    if (result.status === "rejected" && isAppError(result.reason)) {
      const message = result.reason.message;
      after(() =>
        insertError(supabaseClient, {
          errorTableInsert: {
            error_message: message,
            error_url: "/home-layout",
            error_function: "fetchHomeLayoutInitialData",
          },
        }),
      );
    }
  }
  const location = settings.status === "fulfilled" ? settings.value : null;

  return (
    <Footer
      scheduleList={hours.status === "fulfilled" ? hours.value : []}
      specificAddress={location?.SPECIFIC_ADDRESS.system_setting_value ?? ""}
      pinLocation={location?.PIN_LOCATION.system_setting_value ?? ""}
      email={location?.EMAIL.system_setting_value ?? ""}
    />
  );
}

function FooterSkeleton() {
  return (
    <SkeletonStatus label="Loading footer">
      <SimpleGrid cols={{ base: 2, sm: 4 }} maw={1600} mx="auto" p="xl">
        {[0, 1, 2, 3].map((column) => (
          <Stack key={column}>
            <Skeleton height={24} width="60%" />
            <Skeleton height={16} width="80%" />
            <Skeleton height={16} width="70%" />
            <Skeleton height={16} width="75%" />
          </Stack>
        ))}
      </SimpleGrid>
    </SkeletonStatus>
  );
}

const HomeLayout = ({ children }: Props) => (
  <SiteLayout
    header={<Header />}
    footer={
      <Suspense fallback={<FooterSkeleton />}>
        <FooterWithSettings />
      </Suspense>
    }
  >
    {children}
  </SiteLayout>
);

export default HomeLayout;
