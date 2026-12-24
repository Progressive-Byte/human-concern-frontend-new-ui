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
  const isRegistered = String(donor?.donorType || donor?.type || "").toLowerCase() === "user";
  const label = donor?.name || donor?.email || "donor";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Actions for ${label}`}
        className={buttonVariants({
          variant: "ghost",
          size: "icon",
          className: "size-9 text-muted-foreground sm:size-8",
        })}
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[230px]">
        <DropdownMenuItem onClick={() => onViewDetails?.(donor)}>View details</DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEditProfile?.(donor)}>Edit profile</DropdownMenuItem>
        {isRegistered ? (
          <DropdownMenuItem onClick={() => onToggleStatus?.(donor)}>
            {String(donor?.status).toLowerCase() === "active" ? "Suspend donor" : "Activate donor"}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem disabled>Status change for registered donors only</DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onSendEmail?.(donor)}>Send email</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
export default DonorRowActions;
