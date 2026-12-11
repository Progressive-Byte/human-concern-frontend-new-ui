"use client";

import { MoreHorizontal } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const DonorRowActions = ({ donor, onViewDetails, onEditProfile, onToggleStatus, onSendEmail }) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Row actions"
        className={buttonVariants({ variant: "ghost", size: "icon" })}
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[200px]">
        <DropdownMenuItem onClick={() => onViewDetails?.(donor)}>View details</DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEditProfile?.(donor)}>Edit profile</DropdownMenuItem>
        <DropdownMenuItem onClick={() => onToggleStatus?.(donor)}>
          {String(donor?.status).toLowerCase() === "active" ? "Suspend account" : "Activate account"}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onSendEmail?.(donor)}>Send email</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
export default DonorRowActions;
