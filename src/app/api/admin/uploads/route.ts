import type { NextRequest } from "next/server";
import { ADMIN_COOKIE, requireAdmin } from "@/src/server/admin-auth";
import { signUpload } from "@/src/server/cloudinary";
import { handle } from "@/src/server/http";

// POST /api/admin/uploads → firma una subida de imagen a Cloudinary
export async function POST(request: NextRequest) {
  return handle(async () => {
    requireAdmin(request.cookies.get(ADMIN_COOKIE)?.value);
    return signUpload();
  });
}
