import React from "react";
import {
  AlertFrameIcon,
  CheckMarkIcon,
  ClockDraftIcon,
} from "@/components/icons/ArchitecturalIcons";
import { DONATION_STATUS_LABELS, MILESTONE_STATUS_LABELS } from "@/lib/format";
import type { DonationStatus, MilestoneStatus } from "@/lib/types";

export function DonationStatusBadge({ status }: { status: DonationStatus }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-success)]">
        <CheckMarkIcon size={13} />
        {DONATION_STATUS_LABELS[status]}
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-danger)]">
        <AlertFrameIcon size={13} />
        {DONATION_STATUS_LABELS[status]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-warning)]">
      <ClockDraftIcon size={13} />
      {DONATION_STATUS_LABELS[status]}
    </span>
  );
}

export function MilestoneStatusBadge({ status }: { status: MilestoneStatus }) {
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-success)]">
        <CheckMarkIcon size={13} />
        {MILESTONE_STATUS_LABELS[status]}
      </span>
    );
  }
  if (status === "in_progress") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-warning)]">
        <ClockDraftIcon size={13} />
        {MILESTONE_STATUS_LABELS[status]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border-default)] bg-[var(--bg-recessed)] px-3 py-1 text-xs font-semibold text-[var(--ink-secondary)]">
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {MILESTONE_STATUS_LABELS[status]}
    </span>
  );
}
