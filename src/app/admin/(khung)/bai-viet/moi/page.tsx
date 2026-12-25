import type { Metadata } from "next";
import { PostEditor } from "@/components/editor/PostEditor";
import { requireAdmin } from "@/features/auth/session";
import { EMPTY_POST } from "@/features/posts/schema";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Viết bài" };

export default async function NewPostPage() {
  await requireAdmin();
  return <PostEditor post={null} fields={EMPTY_POST} cover={null} siteHost={new URL(siteUrl()).host} />;
}
