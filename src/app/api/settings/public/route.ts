import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultConfig, getStaticQuestions } from "@/lib/static-bank";

export async function GET() {
  const staticPcepCount = getStaticQuestions("PCEP").length;
  const staticPcapCount = getStaticQuestions("PCAP").length;
  const defaultSettings = {
    websiteTitle: "PYTHON CERTIFICATION MOCK EXAM",
    websiteLogo: null,
    theme: "dark",
    registrationEnabled: false,
    maintenanceMode: false,
    examReviewEnabled: true,
    questionVisibility: "ACTIVE_ONLY",
    topics: {
      PCEP: ["Basic Concepts", "Data Types", "Control Flow", "Data Collections", "Functions", "Exceptions"],
      PCAP: ["Modules and Packages", "Exceptions", "Strings", "OOP", "Miscellaneous"],
    },
  };

  try {
    const [settings, configs, pcepCount, pcapCount] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: "global" } }),
      prisma.examConfiguration.findMany(),
      prisma.question.count({ where: { examType: "PCEP", isActive: true } }),
      prisma.question.count({ where: { examType: "PCAP", isActive: true } }),
    ]);

    return NextResponse.json({
      settings: settings ?? defaultSettings,
      configs:
        configs.length > 0
          ? configs
          : [getDefaultConfig("PCEP"), getDefaultConfig("PCAP")],
      questionCounts: {
        PCEP: pcepCount > 0 ? pcepCount : staticPcepCount,
        PCAP: pcapCount > 0 ? pcapCount : staticPcapCount,
      },
    });
  } catch {
    return NextResponse.json({
      storageMode: "local",
      settings: defaultSettings,
      configs: [getDefaultConfig("PCEP"), getDefaultConfig("PCAP")],
      questionCounts: {
        PCEP: staticPcepCount,
        PCAP: staticPcapCount,
      },
    });
  }
}
