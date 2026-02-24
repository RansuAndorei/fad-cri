import { LOGO_LIGHT } from "@/utils/constants";
import { Center, Flex, Loader } from "@mantine/core";
import Image from "next/image";

const CustomLoader = () => {
  return (
    <Center h="100vh" style={{ backgroundColor: "white" }}>
      <Flex gap="xl" align="center">
        <Loader type="dots" size="sm" />
        <Image alt="logo" width={165} height={35} src={LOGO_LIGHT} priority />
        <Loader type="dots" size="sm" />
      </Flex>
    </Center>
  );
};

export default CustomLoader;
