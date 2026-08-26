import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "net.cosmojapan.habitbingo",
  appName: "習慣ビンゴ",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
