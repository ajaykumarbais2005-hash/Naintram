import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NAINTRAM",
    short_name: "NAINTRAM",
    description: "Gender-neutral Indian fashion and botanical cosmetics.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7E4E9",
    theme_color: "#381A27",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
