import { notFound } from "next/navigation";
import { getOssProjectForAdmin } from "@/lib/db/queries";
import DocPagesClient from "./DocPagesClient";

export const dynamic = "force-dynamic";

export default async function AdminOssProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getOssProjectForAdmin(Number(id));
  if (!project) notFound();
  return <DocPagesClient project={project} />;
}
