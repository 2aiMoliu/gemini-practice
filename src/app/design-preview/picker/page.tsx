import { notFound } from "next/navigation";
import { Fixture } from "../fixture";

// The empty page with the model picker open, for design review.
// Exists only in a build with DESIGN_PREVIEW=1.
export default function DesignPreviewPicker() {
  if (process.env.DESIGN_PREVIEW !== "1") notFound();
  return <Fixture empty pickerOpen />;
}
