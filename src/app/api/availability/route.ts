import type { NextRequest } from "next/server";
import { bookingService } from "@/src/server/container";
import { DomainError } from "@/src/server/domain/errors";
import { parseSelection } from "@/src/server/domain/selection";
import { handle } from "@/src/server/http";

// GET /api/availability?items=s4,v12  (s = servicio sin tipos, v = tipo)
export async function GET(request: NextRequest) {
  return handle(async () => {
    const raw = request.nextUrl.searchParams.get("items");
    if (!raw) throw new DomainError("VALIDATION", "items es obligatorio.");
    return bookingService.getAvailability(parseSelection(raw));
  });
}
