import type { Metadata } from "next";
import { SubpageShell } from "@/components/home/SubpageShell";
import { LegalDoc } from "@/components/home/LegalDoc";
import { getLegalPage } from "@/lib/legal";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Chính sách bảo mật | ChargeOps",
  description: "ChargeOps thu dữ liệu gì, dùng để làm gì, ai được xem, chia sẻ với dịch vụ nào và bạn có quyền gì.",
};

export default async function PrivacyPage() {
  const content = await getLegalPage("privacy");
  return (
    <SubpageShell>
      <LegalDoc content={content} />
    </SubpageShell>
  );
}
