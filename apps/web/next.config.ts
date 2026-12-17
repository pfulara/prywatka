import { networkInterfaces } from "node:os";
import path from "node:path";
import type { NextConfig } from "next";

/** Lokalnie kod QR musi prowadzić na adres laptopa w sieci domowej, bo „localhost” na telefonie to telefon. */
const lan =
  process.env.NODE_ENV === "development"
    ? Object.values(networkInterfaces())
        .flat()
        .find((i) => i && i.family === "IPv4" && !i.internal)?.address
    : undefined;

const config: NextConfig = {
  transpilePackages: ["@imprezownia/shared"],
  turbopack: { root: path.resolve(import.meta.dirname, "../..") },
  allowedDevOrigins: lan ? [lan] : [],
  env: { NEXT_PUBLIC_LAN_HOST: lan ?? "" },
};
export default config;
