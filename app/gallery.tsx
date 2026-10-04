/* eslint-disable @typescript-eslint/no-require-imports */
import { Redirect } from "expo-router";

type GalleryModule = typeof import("@/features/dev/ComponentGallery");

/**
 * Dev-only component gallery. In a release build `__DEV__` is false, the `require` below is
 * folded away together with the whole gallery module, and the route just redirects.
 */
export default function Gallery() {
  if (!__DEV__) return <Redirect href="/" />;

  const { ComponentGallery } = require("@/features/dev/ComponentGallery") as GalleryModule;
  return <ComponentGallery />;
}
