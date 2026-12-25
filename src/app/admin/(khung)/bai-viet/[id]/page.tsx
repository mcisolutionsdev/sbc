import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { Danger } from "@/components/admin/parts";
import { PostEditor } from "@/components/editor/PostEditor";
import { requireAdmin } from "@/features/auth/session";
import { deletePostAction } from "@/features/posts/actions";
import { workingFields } from "@/features/posts/service";
import { parseId } from "@/lib/admin-params";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Sửa bài viết" };

export default async function EditPostPage({ params }: PageProps<"/admin/bai-viet/[id]">) {
  await requireAdmin();
  const id = parseId((await params).id);
  const db = getDb();
  const post = id && (await db.post.findUnique({ where: { id } }));
  if (!post) notFound();
  const fields = workingFields(post);
  const cover = fields.coverId ? await db.media.findUnique({ where: { id: fields.coverId }, select: { id: true, fileName: true, width: true, height: true } }) : null;
  return (
    <>
      <PostEditor
        key={post.id}
        post={{ id: post.id, version: post.version, slug: post.slug, publishedAt: post.publishedAt?.toISOString() ?? null, hasDraft: post.draft !== null, fields }}
        fields={{ ...fields, coverId: cover?.id ?? null }}
        cover={cover}
        siteHost={new URL(siteUrl()).host}
      />
      <Danger summary="Xoá bài viết">
        <p>Bài biến mất khỏi web và không khôi phục được. Muốn tạm ẩn thì dùng “Gỡ khỏi web”.</p>
        <ActionForm action={deletePostAction} hidden={{ id: post.id }}><Submit tone="red">Xoá hẳn</Submit></ActionForm>
      </Danger>
    </>
  );
}
