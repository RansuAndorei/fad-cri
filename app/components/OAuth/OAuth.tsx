import { insertError } from "@/app/actions";
import { bookingServiceHref } from "@/utils/bookingService";
import { isAppError } from "@/utils/functions";
import { FacebookIcon } from "@/utils/icons/FacebookIcon";
import { GoogleIcon } from "@/utils/icons/GoogleIcon";
import { supabaseClient } from "@/utils/supabase/client";
import { Button, Divider, Flex } from "@mantine/core";
import { notifications } from "@mantine/notifications";

import { Provider } from "@supabase/supabase-js";
import { usePathname } from "next/navigation";

const OAuth = ({ service }: { service?: string | null }) => {
  const pathname = usePathname();

  const handleSignin = async (provider: Provider) => {
    try {
      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: provider,
        options: {
          redirectTo: `${window.location.origin}${bookingServiceHref("/auth/callback", service)}`,
        },
      });

      if (error) throw error;
    } catch (e) {
      notifications.show({
        message: "Something went wrong. Please try again later.",
        color: "red",
      });
      if (isAppError(e)) {
        await insertError(supabaseClient, {
          errorTableInsert: {
            error_message: e.message,
            error_url: pathname,
            error_function: "handleSignin",
          },
        });
      }
    }
  };

  return (
    <>
      <Divider label="Or with" mt="xl" />
      <Flex align="center" justify="center" gap="md">
        <Button
          type="button"
          leftSection={<FacebookIcon />}
          variant="outline"
          color="blue"
          fz={12}
          style={{ flex: 1 }}
          h={40}
          onClick={() => handleSignin("facebook")}
        >
          Facebook
        </Button>
        <Button
          type="button"
          leftSection={<GoogleIcon />}
          variant="outline"
          color="gray"
          fz={12}
          style={{ flex: 1 }}
          h={40}
          onClick={() => handleSignin("google")}
        >
          Google
        </Button>
      </Flex>
    </>
  );
};

export default OAuth;
