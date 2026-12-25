import type { MetadataRoute } from "next";
import { PAGES, SITE_NAME } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: PAGES.home.description,
    lang: "vi",
    start_url: "/",
    display: "browser",
    background_color: "#f7f9f6",
    theme_color: "#073f32",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
