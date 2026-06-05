"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import GameShell from "@/Components/GameShell";
import {getMockEmployeeDetail} from "@/Data/mockEmployeeDetails"
import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { EmployeeDetailTab } from "@/Types/employeeDetail";

import EmployeeProfileHeader from "./components/EmployeeProfileHeader";
import EmployeeOverviewTab from "./components/EmployeeOverviewTab";
import EmployeeActivityTab from "./components/EmployeeActivityTab";
import EmployeeAttendanceTab from "./components/EmployeeAttendanceTab";
import EmployeePayrollTab from "./components/EmployeePayrollTab";
import EmployeeRequestsTab from "./components/EmployeeRequestsTab";
import EmployeeHistoryTab from "./components/EmployeeHistoryTab";

type EmployeeDetailContainerProps = {
  employeeId: string;
};

const EmployeeDetailContainer = ({
  employeeId,
}: EmployeeDetailContainerProps) => {
  const router = useRouter();
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  const [activeTab, setActiveTab] =
    useState<EmployeeDetailTab>("overview");

  const employee = getMockEmployeeDetail(employeeId);

  if (!employee) {
    return (
      <GameShell>
        <div className="rounded-2xl border border-border bg-game-panel p-6">
          <h1 className="text-xl font-semibold">
            {text.employeeDetail.notFound}
          </h1>

          <button
            type="button"
            onClick={() => router.push("/employee-activity")}
            className="mt-4 rounded-xl bg-primary px-4 py-2 text-primary-foreground"
          >
            {text.employeeDetail.backToEmployees}
          </button>
        </div>
      </GameShell>
    );
  }

  const tabs: {
    id: EmployeeDetailTab;
    label: string;
  }[] = [
    { id: "overview", label: text.employeeDetail.tabs.overview },
    { id: "activity", label: text.employeeDetail.tabs.activity },
    { id: "attendance", label: text.employeeDetail.tabs.attendance },
    { id: "payroll", label: text.employeeDetail.tabs.payroll },
    { id: "requests", label: text.employeeDetail.tabs.requests },
    { id: "history", label: text.employeeDetail.tabs.history },
  ];

  return (
    <GameShell>
      <div className="min-w-0 space-y-5">
        <button
          type="button"
          onClick={() => router.push("/employee-activity")}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {text.employeeDetail.backToEmployees}
        </button>

        <EmployeeProfileHeader employee={employee} />

        <div className="overflow-x-auto rounded-2xl border border-border bg-game-panel p-2">
          <div className="flex min-w-max gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-game-panel-soft hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === "overview" && (
          <EmployeeOverviewTab employee={employee} />
        )}

        {activeTab === "activity" && (
          <EmployeeActivityTab employee={employee} />
        )}

        {activeTab === "attendance" && (
          <EmployeeAttendanceTab employee={employee} />
        )}

        {activeTab === "payroll" && (
          <EmployeePayrollTab employee={employee} />
        )}

        {activeTab === "requests" && (
          <EmployeeRequestsTab employee={employee} />
        )}

        {activeTab === "history" && (
          <EmployeeHistoryTab employee={employee} />
        )}
      </div>
    </GameShell>
  );
};

export default EmployeeDetailContainer;