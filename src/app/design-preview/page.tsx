import { notFound } from "next/navigation";
import { Fixture } from "./fixture";

// Every state of the chat, with fixed content, for design review.
// Decided at build time: a build without DESIGN_PREVIEW=1 ships a real 404 here.
export default function DesignPreview() {
  if (process.env.DESIGN_PREVIEW !== "1") notFound();
  return <Fixture empty={false} />;
}
