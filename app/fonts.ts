import localFont from "next/font/local";

export const lora = localFont({
  src: [
    { path: "./fonts/lora-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/lora-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-lora",
  display: "swap",
});

export const nunito = localFont({
  src: [
    { path: "./fonts/nunito-sans-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/nunito-sans-latin-600-normal.woff2", weight: "600" },
    { path: "./fonts/nunito-sans-latin-700-normal.woff2", weight: "700" },
    { path: "./fonts/nunito-sans-latin-800-normal.woff2", weight: "800" },
  ],
  variable: "--font-nunito",
  display: "swap",
});
