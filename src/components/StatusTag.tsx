type StatusValue =
  | 'pending'
  | 'confirmed'
  | 'cancelled'
  | 'paid'
  | 'unpaid'
  | 'failed'
  | 'active'
  | 'inactive'
  | 'blocked';

const STATUS_STYLES: Record<StatusValue, { label: string; className: string }> = {
  confirmed: {
    label: 'Confirmed',
    className: 'bg-[#E9F3EC] text-[#14532D] border-[#C6E0CE]',
  },
  paid: {
    label: 'Paid',
    className: 'bg-[#E9F3EC] text-[#14532D] border-[#C6E0CE]',
  },
  active: {
    label: 'Active',
    className: 'bg-[#E9F3EC] text-[#14532D] border-[#C6E0CE]',
  },
  pending: {
    label: 'Pending',
    className: 'bg-[#FBF3E2] text-[#854D0E] border-[#ECD7AA]',
  },
  unpaid: {
    label: 'Unpaid',
    className: 'bg-[#F1F3F2] text-[#4B5650] border-[#D8DFDB]',
  },
  inactive: {
    label: 'Inactive',
    className: 'bg-[#F1F3F2] text-[#4B5650] border-[#D8DFDB]',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-[#FCECEC] text-[#881337] border-[#F0C7CF]',
  },
  failed: {
    label: 'Failed',
    className: 'bg-[#FCECEC] text-[#881337] border-[#F0C7CF]',
  },
  blocked: {
    label: 'Blocked',
    className: 'bg-[#FCECEC] text-[#881337] border-[#F0C7CF]',
  },
};

export function StatusTag({ status }: { status: StatusValue }) {
  const config = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-medium leading-5 ${config.className}`}
    >
      {config.label}
    </span>
  );
}
