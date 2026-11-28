import type { Metadata } from "next";
import { SubpageShell } from "@/components/home/SubpageShell";
import { LegalDoc } from "@/components/home/LegalDoc";
import { getLegalPage } from "@/lib/legal";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Điều khoản dịch vụ | ChargeOps",
  description: "Quy định khi tài xế dùng ChargeOps: đặt chỗ, thanh toán, hủy và hoàn tiền, check-in bằng mã QR và báo sự cố.",
};

export default async function TermsPage() {
  const content = await getLegalPage("terms");
  return (
    <SubpageShell>
      <LegalDoc content={content} />
    </SubpageShell>
  );
}
