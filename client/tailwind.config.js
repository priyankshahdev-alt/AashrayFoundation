import { fileURLToPath } from "node:url";
import path from "node:path";

const clientDir = path.dirname(fileURLToPath(import.meta.url));

export default {
  content: [
    path.join(clientDir, "index.html"),
    path.join(clientDir, "src/**/*.{js,jsx}"),
  ],
  corePlugins: {
    // The public website has its own global CSS; never reset it.
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        paper: "#f6f7fb",
        surface: "#ffffff",
        ink: "#1a1a2e",
        textmid: "#3a3b4d",
        muted: "#6b6d80",
        line: "#e6e8f0",
        lineStrong: "#d5d9e8",
        sidebar: "#141233",
        sidebarSoft: "#1e1b47",
        soft: "#f1f4fa",
        wash: "#eff3ff",
        sky: "#c6dbef",
        indigo: "#2e2c8a",
        indigoDeep: "#1a1658",
        sun: "#f6b73c",
        sunStrong: "#96670a",
        stage: "#e9edf5",
        success: "#047857",
        successBg: "#ecfdf5",
        successDot: "#10b981",
        warn: "#92400e",
        warnBg: "#fef3c7",
        danger: "#b42318",
        dangerBg: "#fef2f2",
        dangerLine: "#fecaca",
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', "Segoe UI", "sans-serif"],
        body: ['"Work Sans"', "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        card: "0 6px 24px rgba(20,18,51,0.06)",
        primary: "0 8px 22px rgba(46,44,138,0.28)",
        soft: "0 2px 10px rgba(20,18,51,0.05)",
      },
      borderRadius: {
        card: "22px",
        panel: "26px",
      },
    },
  },
  plugins: [],
};
