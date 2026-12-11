import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    colors: {
      ink: "#12131A", sidebar: "#12131A", active: "#242631", canvas: "#FFFFFF", surface: "#F7F8FA", line: "#E6E8EC",
      lavender: "#E0DBFA", ice: "#EAF0F6", lime: "#EDF9A6", mint: "#D8F2E7", blue: "#DCE8FC", amber: "#FCE7C2", rose: "#F8DADD",
      muted: "#5B616E", faint: "#8A909E", pro: "#F59E0B"
    }, boxShadow: { soft: "0 8px 24px rgba(18,19,26,.05)" }
  } }, plugins: []
};
export default config;
