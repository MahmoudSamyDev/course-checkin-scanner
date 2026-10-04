/* eslint-disable @typescript-eslint/no-require-imports */
import { Redirect } from "expo-router";

type GalleryModule = typeof import("@/features/dev/ComponentGallery");

/**
 * Dev-only component gallery. In a release build `__DEV__` is false, the `require` below is
 * folded away together with the whole gallery module, and the route just redirects.
 */
export default function Gallery() {
  // The require sits inside a constant-false block in release, which Metro removes before it
  // collects dependencies — an early `return` does not (the mock leaked that way once).
  if (__DEV__) {
    const { ComponentGallery } = require("@/features/dev/ComponentGallery") as GalleryModule;
    return <ComponentGallery />;
  }
  return <Redirect href="/" />;
}
