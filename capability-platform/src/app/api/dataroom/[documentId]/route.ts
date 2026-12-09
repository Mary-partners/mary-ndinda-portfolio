import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { decideOrgAccess } from "@/lib/tenancy/access";
import { signedDownloadUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

// Streams a private data-room document via a short-lived signed URL. Access is
// checked against the viewer's membership of the owning organisation.
export async function GET(_req: Request, { params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });

  const doc = await prisma.dataRoomDocument.findUnique({ where: { id: documentId } });
  if (!doc) return NextResponse.json({ error: "not found" }, { status: 404 });

  const access = decideOrgAccess(user, doc.orgId);
  if (!access.allowed) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  if (!doc.storageKey) return NextResponse.json({ error: "No file stored. Secure file storage is being enabled." }, { status: 409 });

  const url = await signedDownloadUrl(doc.storageKey, 300);
  if (!url) return NextResponse.json({ error: "storage not configured" }, { status: 503 });
  return NextResponse.redirect(url);
}
