"use client";

import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ScheduleRowActions = ({ donationId }) => {
  const router = useRouter();
  const id = String(donationId || "").trim();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Recurring payment actions"
        className={buttonVariants({
          variant: "ghost",
          size: "icon",
          className: "size-9 text-muted-foreground sm:size-8",
        })}
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem
          disabled={!id}
          onClick={() => {
            if (id) router.push(`/admin/schedules/${id}`);
          }}
        >
          View details
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ScheduleRowActions;
