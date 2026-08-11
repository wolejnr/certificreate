import { CertificateTemplate } from "@/components/certificate/CertificateTemplate";
import type { CertificateData } from "@/types/certificate";

const PLACEHOLDER: CertificateData = {
  recipientName: "Marcus Whitfield",
  courseTitle: "Coding With AI: Planning To Production",
  dateAwarded: "07/13/2026",
  instructorName: "Brad Traversy",
};

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div className="w-full max-w-4xl">
        <CertificateTemplate data={PLACEHOLDER} />
      </div>
    </main>
  );
}
