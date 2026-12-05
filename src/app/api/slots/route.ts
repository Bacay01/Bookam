import type { NextRequest } from "next/server";
import { getSlots } from "@/lib/slots";

export async function GET(req: NextRequest) {
  const service = req.nextUrl.searchParams.get("service");
  const date = req.nextUrl.searchParams.get("date");

  if (!service || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({ error: "service and date (YYYY-MM-DD) are required" }, { status: 400 });
  }

  const slots = await getSlots(service, date);
  if (!slots) return Response.json({ error: "Service not found" }, { status: 404 });

  return Response.json({ slots });
}
