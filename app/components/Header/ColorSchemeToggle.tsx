import { ActionIcon, useComputedColorScheme, useMantineColorScheme } from "@mantine/core";
import { IconMoonStars, IconSun } from "@tabler/icons-react";

const ColorSchemeToggle = () => {
  const { setColorScheme } = useMantineColorScheme();
  const colorScheme = useComputedColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <ActionIcon
      onClick={() => setColorScheme(isDark ? "light" : "dark")}
      variant="light"
      color={isDark ? "gray" : "dark"}
    >
      {isDark ? <IconSun size={16} /> : <IconMoonStars size={16} />}
    </ActionIcon>
  );
};

export default ColorSchemeToggle;
