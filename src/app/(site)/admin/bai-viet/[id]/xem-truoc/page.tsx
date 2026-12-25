import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostArticle } from "@/components/PostArticle";
import { requireAdmin } from "@/features/auth/session";
import { excerptOf } from "@/features/posts/content";
import { workingFields } from "@/features/posts/service";
import { parseId } from "@/lib/admin-params";
import { vnDate } from "@/lib/dates";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Xem trước bài viết", robots: { index: false, follow: false } };

export default async function PreviewPage({ params }: PageProps<"/admin/bai-viet/[id]/xem-truoc">) {
  await requireAdmin();
  const id = parseId((await params).id);
  const db = getDb();
  const post = id && (await db.post.findUnique({ where: { id } }));
  if (!post) notFound();
  const fields = workingFields(post);
  const cover = fields.coverId ? await db.media.findUnique({ where: { id: fields.coverId } }) : null;
  return (
    <article className="article">
      <p className="hint" role="status">Đây là bản xem trước, chỉ quản trị viên thấy.</p>
      <PostArticle
        post={{ ...fields, title: fields.title || "Chưa có tiêu đề", excerpt: fields.excerpt || excerptOf(fields.content), cover, day: vnDate(post.publishedAt ?? new Date()) }}
      />
    </article>
  );
}
