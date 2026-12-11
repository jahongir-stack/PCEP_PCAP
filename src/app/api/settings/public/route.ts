import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [settings, configs, pcepCount, pcapCount] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: "global" } }),
      prisma.examConfiguration.findMany(),
      prisma.question.count({ where: { examType: "PCEP", isActive: true } }),
      prisma.question.count({ where: { examType: "PCAP", isActive: true } }),
    ]);

    return NextResponse.json({
      settings: settings ?? {
        websiteTitle: "PYTHON CERTIFICATION MOCK EXAM",
        websiteLogo: null,
        theme: "dark",
        registrationEnabled: true,
        maintenanceMode: false,
        examReviewEnabled: true,
        questionVisibility: "ACTIVE_ONLY",
        topics: {
          PCEP: ["Basic Concepts", "Data Types", "Control Flow", "Data Collections", "Functions", "Exceptions"],
          PCAP: ["Modules and Packages", "Exceptions", "Strings", "OOP", "Miscellaneous"],
        },
      },
      configs,
      questionCounts: {
        PCEP: pcepCount,
        PCAP: pcapCount,
      },
    });
  } catch (error) {
    console.error("Public settings error:", error);
    return NextResponse.json({ error: "Failed to load settings." }, { status: 500 });
  }
}
