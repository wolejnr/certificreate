import { CertificateEditor } from "@/components/certificate/CertificateEditor";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex h-13 shrink-0 items-center gap-2.5 border-b border-app-border bg-app-surface px-[18px]">
        <span className="font-semibold tracking-tight">
          Certifi<span className="text-app-accent">create</span>
        </span>
        <span className="text-[12.5px] text-app-faint">Black Border</span>
      </header>

      <CertificateEditor />
    </div>
  );
}
