import { getAllOssProjects } from "@/lib/db/queries";
import OssProjectsClient from "./OssProjectsClient";

export const dynamic = "force-dynamic";

export default async function AdminOpenSourcePage() {
  const projects = await getAllOssProjects();
  return <OssProjectsClient projects={projects} />;
}
