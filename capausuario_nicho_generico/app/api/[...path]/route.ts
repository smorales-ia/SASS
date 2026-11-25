import { handlers } from "@/lib/capabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const { GET, POST, PATCH, PUT, DELETE } = handlers;
