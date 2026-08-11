import type { CertificateData } from "@/types/certificate";

interface CertificateFormProps {
  value: CertificateData;
  onChange: (next: CertificateData) => void;
}

const FIELDS: { key: keyof CertificateData; label: string }[] = [
  { key: "recipientName", label: "Recipient name" },
  { key: "courseTitle", label: "Course or achievement" },
  { key: "dateAwarded", label: "Date" },
  { key: "instructorName", label: "Instructor" },
];

export function CertificateForm({ value, onChange }: CertificateFormProps) {
  return (
    <div className="flex flex-col gap-3.5">
      {FIELDS.map(({ key, label }) => (
        <div key={key}>
          <label htmlFor={key} className="mb-1.5 block text-xs text-app-muted">
            {label}
          </label>
          <input
            id={key}
            value={value[key]}
            onChange={(event) => onChange({ ...value, [key]: event.target.value })}
            className="w-full rounded-sm border border-app-border bg-app-surface-2 px-[11px] py-[9px] text-app-text outline-none focus:border-app-accent focus:ring-3 focus:ring-app-accent/20"
          />
        </div>
      ))}
    </div>
  );
}
