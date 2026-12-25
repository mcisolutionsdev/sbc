import type { Metadata } from "next";
import NotFound from "./(site)/not-found";
import SiteLayout from "./(site)/layout";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

export default function RootNotFound() {
  return (
    <SiteLayout>
      <NotFound />
    </SiteLayout>
  );
}
