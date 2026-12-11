import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { siteSettingsSchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdmin();
    const settings = await prisma.siteSetting.findUnique({ where: { id: "global" } });
    return NextResponse.json({ settings });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load settings." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = siteSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload." },
        { status: 400 }
      );
    }

    const updated = await prisma.siteSetting.upsert({
      where: { id: "global" },
      update: {
        websiteTitle: parsed.data.websiteTitle,
        websiteLogo: parsed.data.websiteLogo ?? null,
        theme: parsed.data.theme,
        registrationEnabled: parsed.data.registrationEnabled,
        maintenanceMode: parsed.data.maintenanceMode,
        examReviewEnabled: parsed.data.examReviewEnabled,
        questionVisibility: parsed.data.questionVisibility,
        topics: parsed.data.topics,
      },
      create: {
        id: "global",
        websiteTitle: parsed.data.websiteTitle,
        websiteLogo: parsed.data.websiteLogo ?? null,
        theme: parsed.data.theme,
        registrationEnabled: parsed.data.registrationEnabled,
        maintenanceMode: parsed.data.maintenanceMode,
        examReviewEnabled: parsed.data.examReviewEnabled,
        questionVisibility: parsed.data.questionVisibility,
        topics: parsed.data.topics,
      },
    });

    return NextResponse.json({ settings: updated });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}
