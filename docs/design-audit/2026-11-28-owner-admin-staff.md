# Rà giao diện 3 phân hệ: Chủ trạm (owner) · Quản trị (admin) · Nhân viên (staff)

Ngày: 28/11/2026 · Người rà: vai UX/UI · Nhánh: `phamthang44/design-audit-3-phan-he`
Phạm vi: `chargeops-web/apps/web` (một app, định tuyến theo vai) + `chargeops-web/packages/ui`.
Bước này **không sửa code sản phẩm**. Chỉ có bản rà + ticket.

## 0. Cách rà và mức tin cậy

- Chạy dev server thật (`vite`, chế độ mock mặc định, chọn vai bằng `?as=owner|admin|staff`), mở bằng trình duyệt Orca ở 1440×900, chụp ảnh **giao diện tối** (giao diện mặc định đang lưu) và 6 ảnh **giao diện sáng**. Ảnh ở thư mục [`2026-11-28-anh/`](./2026-11-28-anh/).
- Rà code bằng grep cho các dấu hiệu "AI slop": emoji/ký tự làm icon, màu hex cứng, màu Tailwind thô ngoài token, chữ hoa giãn chữ, gradient, shadow, card lồng card, chấm trang trí, `animate-pulse`.
- Đối chiếu với `DESIGN_SYSTEM.md` (luật một lớp viền), `packages/tokens/tokens.css`, skill `design-taste-frontend` (mục 3.C icon, 3.D emoji, 4.4 card/shape, 9 AI tells, 9.G gạch ngang dài). Skill này tự ghi dashboard/admin nằm ngoài phạm vi chính, nên chỉ dùng phần "dấu hiệu AI" và pre-flight, không dùng phần landing page.
- **Ảnh chỉ thấy màn hình đầu (viewport)**: app cuộn bên trong khung, nên `full-screenshot` không lấy được phần dưới. Phần dưới màn và các drawer/modal được rà **bằng code**, ghi rõ ở mục 5.

### Ảnh đã chụp

| Phân hệ | Ảnh |
|---|---|
| Owner | `owner-dashboard` · `owner-bookings` · `owner-chargers` · `owner-tickets` · `owner-stations` · `owner-pricing` · `owner-revenue` · `owner-staff` · `owner-license` · `owner-assistant` · `owner-agents` · `owner-notifications` |
| Admin | `admin-dashboard` · `admin-notifications` · `admin-tickets` · `admin-stations` · `admin-approvals` · `admin-licenses` · `admin-users` · `admin-observability` · `admin-kb` · `admin-prohibited-terms` |
| Staff | `staff-dashboard` · `staff-chargers` · `staff-bookings` · `staff-tickets` · `staff-notifications` |
| Giao diện sáng | `light-owner-chargers` · `light-owner-bookings` · `light-owner-staff` · `light-staff-dashboard` · `light-staff-chargers` · `light-admin-dashboard` |

---

## 1. Ngôn ngữ thiết kế chuẩn (rút từ màn Trụ sạc của owner)

Màn chuẩn: `owner/pages/Chargers.tsx` + `owner/features/chargers/*`. Ảnh: `light-owner-chargers.png`, `owner-chargers.png`.

### 1.1 Màu (chỉ dùng token, không dùng hex hay màu Tailwind thô)

| Vai trò | Token | Ghi chú |
|---|---|---|
| Nền trang | `bg-canvas` | |
| Bề mặt card | `bg-surface`; dải tiêu đề cột/nhóm `bg-surface-2` | |
| Viền | `border-line` (khung) · `border-hairline` (đường chia hàng) | Chỉ 2 màu xám viền, theo `DESIGN_SYSTEM.md` §6 |
| Chữ | `text-ink` (tiêu đề) · `text-body` · `text-muted` (phụ) · `text-faint` (mã, ghi chú) | |
| Nhấn | `owner` / `brand` (owner và staff: brand trỏ về emerald qua `data-accent="owner"`; admin: indigo) | Mỗi console **một** màu nhấn |
| Trạng thái | Chỉ qua `StatusPill` tone `good · warn · bad · brand(info) · neutral` | Pill không có chấm |

### 1.2 Chữ

| Vai trò | Cỡ/độ đậm | Component |
|---|---|---|
| Tiêu đề trang | 22px / 700, chữ thường đầu câu | `PageHeader` |
| Mô tả trang | 13.5px / `text-muted` | `PageHeader.subtitle` |
| Tiêu đề card ("Cổng A1") | 15px / 600 | |
| Dòng meta | 12.5px / `text-muted`, ngăn bằng `·` (tối đa 1–2 lần/dòng) | |
| Mã kỹ thuật ("C-01") | 11.5px / `text-faint`, `tabular-nums` | |
| Nhãn số liệu | 12px / 500 / `text-muted`; giá trị 20px / 600 / `tabular-nums` | `MetricStrip` + `MetricCard` |
| Nhãn nút phụ | 12px, icon 13–15px đi trước | `Button size="sm" variant="ghost"` |

Không chữ HOA giãn chữ, không nghiêng trang trí, không `font-bold` cho mọi thứ.

### 1.3 Khoảng cách, bo góc, độ nổi

- Header trang `mb-5`; dải số liệu `mb-4`; khoảng cách giữa các card nhóm `gap-[13px]`; trong card `px-4 py-3`; các hàng chia bằng `divide-hairline`, không lồng card con.
- Bo góc: card `rounded-card` (12px), điều khiển `rounded-ctl` (9px), pill `rounded-full`. Không dùng `rounded-[18px]`, `rounded-[2rem]`, `rounded-xl` lẻ.
- Độ nổi: **chỉ viền 1px, không shadow**. Màn chuẩn không dùng `shadow-*`.

### 1.4 Component dùng lại

`PageHeader` · `MetricStrip`/`MetricCard` · `Card` (một lớp viền, `bordered={false}` khi nằm trong khung khác) · `StatusPill` · `Button` (`primary` accent owner/brand, `secondary`, `ghost`, `danger-soft` chỉ cho hành động huỷ/xoá/báo lỗi) · `Skeleton` đúng hình bố cục · `ApiErrorState` · `EmptyState` · `Banner` (thay cho mọi ghi chú có emoji ℹ️/⚠️).

Icon: **bộ icon nội bộ `@chargeops/ui` (`packages/ui/src/icons.tsx`)**, nét kiểu Feather, `strokeWidth` 1.8, cỡ 13–17px. Repo không dùng Phosphor/Lucide; giữ một bộ duy nhất.

### 1.5 Lỗi nhỏ ngay trong màn chuẩn (không đổi "gu", chỉ dọn)

- `ChargerStatusGuide.tsx` dùng ký tự `(▼)` làm icon mở/đóng và 34 class màu Tailwind thô (`emerald-…`, `amber-…`).
- Mô tả màn có gạch ngang dài "—" (chuỗi i18n `chargers.description`).
- `ChargerStatsStrip`, `BookingSummaryStrip`, `StationSummary` vẫn truyền `accent="#5b54e8"`… vào `MetricCard`: prop đã bị bỏ qua (deprecated), không ảnh hưởng hình, nhưng để lại hex cứng trong code.

---

## 2. Danh sách lỗi

Mức độ: **Cao** = người dùng thấy ngay / Thắng đã nêu / sai nhất quán lớn · **Vừa** = lệch chuẩn rõ ở màn chính · **Thấp** = dọn dẹp, màn phụ.

### 2.1 Dùng chung (shared + packages/ui), 9 lỗi

| # | Mức | Màn/khu | Vấn đề | Cách sửa đề xuất | File |
|---|---|---|---|---|---|
| C1 | Cao | Mọi bảng có mã (booking, phiếu hỗ trợ, hoàn tiền) | Chưa có component hiển thị mã dài. Mã booking thật do backend sinh là `BK-` + 20 ký tự hex (23 ký tự, xem `BookingServiceImpl.generateBookingCode`), khi không có mã thì frontend in **UUID 36 ký tự** (`b.bookingCode \|\| b.bookingId`). | Tạo component `CodeText` trong `packages/ui`: font mono 11.5–12px `text-faint`/`text-brand`, rút gọn giữa khi dài hơn 12 ký tự (`BK-3F9A…F8B2`, UUID → `3f9a2c…d41e`), `title` + `aria-label` chứa mã đầy đủ, nút `IconCopy` 12px hiện khi hover/focus, bấm thì chép mã đầy đủ và báo toast "Đã chép mã". Mã ngắn (≤ 12 ký tự, như mock `BK-39002`) hiện nguyên. Chỉ đổi cách hiển thị, giá trị chép/tìm kiếm vẫn là mã đầy đủ. | `packages/ui/src/CodeText.tsx` (mới), `packages/ui/src/index.ts` |
| C2 | Vừa | Modal/drawer phiếu hỗ trợ (cả 3 vai) | Ký tự `✕` làm nút đóng | `IconX` 16px trong nút ghost có `aria-label` | `shared/tickets/components/AssignTicketDrawer.tsx:119`, `EscalateTicketModal.tsx:55`, `ResolveTicketModal.tsx:61`, `packages/ui/src/StationGallery.tsx:246` |
| C3 | Vừa | Trang Hỗ trợ, Cài đặt | Emoji `ℹ️` trong ghi chú; cờ `🇻🇳 🇬🇧` ở chọn ngôn ngữ | Ghi chú dùng `Banner status="info"` hoặc `IconInfoCircle`; ngôn ngữ dùng `IconGlobe` + nhãn "Tiếng Việt / English" | `shared/tickets/TicketsPage.tsx:353`, `shared/settings/SettingsPage.tsx:30` |
| C4 | Vừa | Timeline, liên kết | Ký tự `→ ↗ ↑↓ ↵` làm icon (trừ phím tắt trong ô tìm kiếm, giữ được vì là ký hiệu phím) | `IconArrowRight` 12px; bỏ "→" khỏi chuỗi i18n mặc định ("Chi tiết hồ sơ →", "Quản lý nhân viên trạm →") | `shared/tickets/components/TicketEventTimeline.tsx:99`, `shared/equipment/EquipmentStatusHistoryDrawer.tsx:233`, `shared/tickets/TicketDetail.tsx:283`, `shared/tickets/components/AssignTicketDrawer.tsx:172,254`, `shared/nav/PlatformSwitcher.tsx:212`, `i18n/locales/{vi,en}/tickets.json` |
| C5 | Vừa | Thẻ lỗi, tìm kiếm, cài đặt | Eyebrow chữ HOA 9.5px giãn chữ 0.18em (mẫu "AI slop" số 1 của skill) | Chữ thường đầu câu 12px/500 `text-muted`, hoặc bỏ hẳn | `shared/components/ApiErrorCard.tsx:119`, `shared/components/ResourceStateCard.tsx:130`, `shared/search/HeaderSearch.tsx:381`, `shared/settings/SettingsPage.tsx:71`, `shared/tickets/components/AdminRefundPolicyModal.tsx:188`, `OwnerDisputeAdmissionCard.tsx:83`, `ReviewEscalationModal.tsx:86` |
| C6 | Vừa | Thẻ duyệt chính sách hoàn tiền | Gradient trang trí `bg-gradient-to-br from-brand-soft/70 via-surface` | Nền phẳng `bg-surface-2` hoặc `bg-good-soft` | `shared/tickets/components/AdminRefundPolicyReviewCard.tsx:178,465` |
| C7 | Thấp | Avatar mọi nơi | Chữ viết tắt sai: "Lê Thị Mai (Staff)" → `L(`, "Hoàng Văn Nam (Staff)" → `H(` (ảnh `admin-users.png`) | `initialsOf` bỏ phần trong ngoặc và ký tự không phải chữ | `packages/ui/src/Avatar.tsx:44` |
| C8 | Thấp | Phiếu hỗ trợ, pháp lý | Màu Tailwind thô (`amber-…`, `emerald-…`) | Đổi sang token `warn/good/bad/info` | `shared/tickets/TicketList.tsx`, `TicketStatusBanners.tsx`, `TicketErrorState.tsx`, `shared/components/PolicyMarkdownViewer.tsx`, `shared/legal/LegalPolicies.tsx` |
| C9 | Thấp | Thiếu icon | Bộ icon chưa có icon tiện ích trạm (wifi, cà phê, đỗ xe…), nên owner phải dùng emoji (O5) | Thêm vào `icons.tsx`, cùng lưới 24×24 và nét 1.8 như icon cũ. Feather có sẵn `wifi`, `coffee`, `shopping-bag`, `droplet`, `credit-card`, `shield`. Feather không có đồ ăn, đỗ xe, phòng chờ: lấy path `utensils`, `square-parking`, `sofa` của Lucide (nhánh của Feather, cùng phong cách, giấy phép ISC). Nhà vệ sinh dùng `IconUsers`. Tên: `IconWifi`, `IconCoffee`, `IconShoppingBag`, `IconDroplet`, `IconCreditCard`, `IconUtensils`, `IconParking`, `IconSofa` | `packages/ui/src/icons.tsx` |

Không phải lỗi: admin dùng màu nhấn indigo `#5b54e8`. Đây là token có chủ đích (`--color-brand` cho admin), dùng phẳng, không gradient, nên không tính là "tím AI".

### 2.2 Owner, 11 lỗi

| # | Mức | Màn | Vấn đề | Cách sửa đề xuất | File |
|---|---|---|---|---|---|
| O1 | Cao | **Đặt chỗ** (Thắng nêu) | Mã booking hiện nguyên chuỗi 23 ký tự (hoặc UUID 36 ký tự khi thiếu mã), chữ xanh đậm 11.5px, chiếm cột rộng nhất, lặp lại ở tiêu đề drawer 16px đậm. Ảnh mock chỉ thấy `BK-39002` vì dữ liệu mock ngắn. | Dùng `CodeText` (C1) ở bảng, thẻ mobile, tiêu đề drawer (tiêu đề drawer: mã rút gọn 13px mono + nút chép; tên tài xế làm dòng chính). Cột "Mã" thu từ `0.9fr` về độ rộng cố định ~120px để nhường chỗ cột Tài xế. | `owner/features/bookings/BookingTable.tsx:63`, `BookingCards.tsx:24`, `BookingDetailDrawer.tsx:83` |
| O2 | Cao | **Nhân viên** (Thắng nêu "màn nhân viên dùng emoji") | Ghi chú cuối danh sách dùng emoji `ℹ️` (ảnh `owner-staff.png`); dòng meta ngăn bằng `•` thay vì `·`; chấm xanh trang trí trước tên trạm; nhãn "Đang trực" là badge tự vẽ 10px thay vì `StatusPill`; cột "Nhân viên" của ma trận quyền rộng 56px nên chữ xuống 2 dòng; card có `shadow-subtle` | `Banner status="info"` thay khối ghi chú; `·` như màn chuẩn; bỏ chấm; `StatusPill tone="good"`; cột ma trận 72px; bỏ shadow | `owner/pages/Staff.tsx:213,217,247,253,255,289`, `owner/features/staff/StaffCapabilityMatrix.tsx:17,29,40` |
| O3 | Vừa | Tổng quan | 4 ô số liệu là card rời và 3 ô tiền là card rời (màn chuẩn dùng `MetricStrip`); bộ lọc trạm + 7/30 ngày bị bọc trong một khung có viền; **2 nút "Làm mới"** cùng ý trên một màn; tiền in "3.360.000 ₫" (Intl currency) trong khi nơi khác in "₫156.000"; bảng xếp hạng trạm là card lồng trong card và có thanh tiến độ nền đầy | `MetricStrip` cho cả hai hàng; bỏ khung bộ lọc (đặt thẳng dưới header); giữ 1 nút "Làm mới" ở header; dùng `formatVnd`/`formatVndCompact`; hàng xếp hạng chia bằng `divide-hairline`, thanh tiến độ không nền | `owner/pages/OwnerDashboard.tsx`, `owner/features/revenue/OwnerFinanceCharts.tsx:44,591`, `i18n/locales/{vi,en}/ownerDashboard.json` |
| O4 | Vừa | Tài chính & Hoàn tiền | Số tiền hoàn bằng 0 vẫn tô đỏ ("0₫" đỏ, ảnh `owner-revenue.png`); "+₫0" ở Thu ròng; ngày giờ xuống 2 dòng trong ô; mã booking dài (như O1); 3 kiểu viết tiền trên một màn (`₫21,7tr`, `₫156.000`, `0₫`) | Số 0 dùng `text-faint` và in "—"; mã dùng `CodeText`; ngày giờ một dòng `dd/MM HH:mm`; luôn qua `formatVnd` | `owner/features/revenue/FinanceLedgerTab.tsx:237-238`, `OwnerRefundsTab.tsx`, `TxTable.tsx`, `ReceiptsDrawer.tsx`, `RefundAttemptsDrawer.tsx` |
| O5 | Vừa | Drawer chi tiết trạm, modal tiện ích | Tiện ích trạm hiển thị bằng emoji (`📶 🍜 ☕ 🅿️ 🛡️ 🚻 🛋️ 🏧 🚿 🛍️`, từ `AMENITY_EMOJI` trong `packages/api`); điều kiện hiển thị dùng ký tự `✓ ✗`; nút liên kết có "→", "↗" trong chuỗi | Bảng ánh xạ tiện ích → icon đặt **trong owner** (không sửa `packages/api`), dùng icon từ C9; `IconCheckCircle`/`IconX` + chữ; `IconArrowRight` sau nhãn | `owner/features/stations/StationDetailDrawer.tsx:411,473,586,695,771,805,865-882,911`, `AmenitiesModal.tsx:72`, `i18n/locales/{vi,en}/owner.json` (khóa `stations.drawer.eligibility.*`) |
| O6 | Vừa | Đổi trạng thái vận hành trạm | 32 class màu Tailwind thô (`emerald-600`, `dark:emerald-300`…), ký tự `✓` | Token `good/warn/bad`, `IconCheck` | `owner/features/stations/ChangeOperationalStatusModal.tsx:281` |
| O7 | Thấp | Giá & giờ | "✓ Đang mở 24/7" có ký tự trong chuỗi; mũi tên "→" giữa giá cũ/mới là `<span>` chữ | Bỏ ✓ khỏi chuỗi, thêm `IconCheckCircle`; mũi tên giữa giá trị dùng `IconArrowRight` 12px `text-faint` | `owner/features/pricing/OperatingHoursStep.tsx:118`, `PricingConfirmModal.tsx:145,165,198,221`, `owner.json` (`pricing.steps.step2.is247`) |
| O8 | Thấp | Thử lại hoàn tiền | Nút đóng `✕`; 6 class màu thô | `IconX`; token | `owner/features/revenue/OwnerRefundRetryModal.tsx:77` |
| O9 | Thấp | Trụ sạc (màn chuẩn) | Các lỗi nhỏ ở mục 1.5 | `IconChevronDown`; token; bỏ "—"; xoá prop `accent` hex (không đổi hình) | `owner/features/chargers/ChargerStatusGuide.tsx`, `ChargerStatsStrip.tsx`, `owner/features/bookings/BookingSummaryStrip.tsx`, `owner/features/stations/StationSummary.tsx`, `owner.json` (`chargers.description`) |
| O10 | Thấp | Giấy phép | 9 mã hex cứng | Token | `owner/pages/License.tsx` |
| O11 | Thấp | Trợ lý chính sách | 23 + 8 class màu thô, ký tự "↗" | Token, icon | `owner/pages/Assistant.tsx`, `owner/features/assistant/PolicyPromptLibrary.tsx:545` |

`owner/pages/Dashboard.tsx` (bản cũ) không còn được định tuyến (`OwnerConsole` dùng `OwnerDashboard`). Không sửa, chỉ ghi nhận.

### 2.3 Admin, 8 lỗi

| # | Mức | Màn | Vấn đề | Cách sửa đề xuất | File |
|---|---|---|---|---|---|
| A1 | Cao | Tổng quan (Điều phối nền tảng) | Card lồng card lồng card: panel có viền → mỗi hồ sơ là card có viền → mô tả khiếu nại là hộp đỏ có viền (ảnh `admin-dashboard.png`). Ký tự `✓ ↓ →` làm icon; 4 ô số liệu là card rời; "Xem tất cả" mỗi panel một màu (indigo, đỏ) | Hàng trong panel chia bằng `divide-hairline`, mô tả khiếu nại là chữ `text-bad` không khung; `IconCheckCircle`, `IconArrowRight`, `IconChevronDown`; `MetricStrip`; liên kết cùng màu `text-brand` | `admin/pages/Dashboard.tsx:276,301,326,350,446,468,616,638,804,826,974`, `i18n/locales/{vi,en}/admin.json` (`dashboard.queues.viewAll`, `dashboard.usersOverview.viewAll`) |
| A2 | Vừa | Người dùng | Nhãn vai trò chữ HOA giãn chữ 10px, mỗi vai một màu (ảnh `admin-users.png`), hex cứng | `StatusPill` chữ thường: tài xế/nhân viên `neutral`, chủ trạm `good`, quản trị `ink` | `admin/pages/Users.tsx:320`, `admin/features/users/UserDetailDrawer.tsx:41` |
| A3 | Vừa | Hàng đợi hoàn tiền | Gradient `bg-gradient-to-b` trên 4 thẻ số liệu và khung cảnh báo; `rounded-[18px]` ngoài thang bo góc; ~75 class màu thô | Nền phẳng, `rounded-card`, token; 4 thẻ số liệu → `MetricStrip` | `admin/features/refunds/RefundQueueTab.tsx:194,232,263,291`, `RefundExecutionDrawer.tsx:603`, `RefundAttemptTimeline.tsx` |
| A4 | Vừa | Mã giao dịch/hoàn tiền | Mã booking/hoàn tiền dài in nguyên | `CodeText` (C1) | `admin/features/refunds/RefundQueueTab.tsx`, `RefundExecutionDrawer.tsx`, `admin/features/licenses/LicenseDetailDrawer.tsx` |
| A5 | Vừa | Kho chính sách, Giám sát | 39 + 6 class màu thô, 2 hex | Token | `admin/pages/PolicyKB.tsx`, `admin/pages/Observability.tsx` |
| A6 | Thấp | Drawer/modal giấy phép, từ cấm, duyệt, cấp trụ | Nút đóng `✕`; "Đang hoạt động ✓"; "→" làm dấu bước, "↗" liên kết ngoài | `IconX`; bỏ ✓ khỏi chuỗi; `IconChevronRight` giữa các bước | `admin/features/licenses/LicenseHistoryDrawer.tsx:50`, `admin/features/prohibited-terms/TermHistoryDrawer.tsx:73`, `TermUpsertModal.tsx:174`, `admin/pages/Approvals.tsx:258,385`, `admin/pages/Provisioning.tsx:139`, `admin/features/stations/StationProvisioningWorkspace.tsx:225`, `admin/features/stations/StationDetailDrawer.tsx:248,590`, `admin.json` (`approvals.detail.submittedVal`) |
| A7 | Thấp | Từ cấm | Pill chữ HOA giãn chữ 0.15em | Chữ thường 12px | `admin/pages/ProhibitedTerms.tsx:139` |
| A8 | Thấp | Trạm sạc | Tiêu đề viết hoa mọi chữ "Quản Lý Trạm & Trụ Sạc" (các màn khác viết hoa đầu câu); nhãn phụ "Trụ / cổng sạc" lặp ở mọi hàng | "Quản lý trạm & trụ sạc"; đưa nhãn phụ lên tiêu đề cột | `admin/pages/Stations.tsx`, `admin.json` |

`admin/pages/Analytics.tsx`, `Bookings.tsx`, `Transactions.tsx` không có route trong `AdminConsole.tsx`, nên không rà và không đưa vào ticket.

### 2.4 Staff, 7 lỗi

| # | Mức | Màn | Vấn đề | Cách sửa đề xuất | File |
|---|---|---|---|---|---|
| N1 | Cao | **Thiết bị** (Thắng nêu "emoji") | Mã nguồn staff **không có emoji Unicode**. Thứ trông như emoji là **ký tự làm icon**: mọi nút đổi trạng thái in "→ Ngoại tuyến / → Bảo trì / → Sẵn sàng" (chuỗi `"setTo": "→ {{status}}"`); "→" trong dialog và lịch sử. Thêm: đầu mỗi trụ dùng `IconWrench` (cờ lê) trong khi menu dùng `IconBolt`; nút "→ Ngoại tuyến" tô đỏ `danger-soft` dù không phải hành động phá huỷ, nên mỗi hàng có 2 nút đỏ (ảnh `staff-chargers.png`) | Bỏ "→" khỏi chuỗi; mỗi nút có icon theo trạng thái đích: Ngoại tuyến `IconPause`, Bảo trì `IconWrench`, Sẵn sàng `IconPlay`; "→" giữa trạng thái cũ/mới dùng `IconArrowRight`; đầu trụ dùng `IconBolt`; nút đổi trạng thái dùng `secondary`, chỉ "Báo sự cố" là `danger-soft` | `staff/pages/StaffChargers.tsx:300,334,398,410`, `staff/features/StaffStatusChangeDialog.tsx:118`, `staff/features/StaffStatusHistoryDrawer.tsx:197`, `i18n/locales/{vi,en}/staff.json` (`chargers.setTo`) |
| N2 | Cao | Tổng quan | Giờ in kiểu 12 giờ "09:41 PM – 10:41 PM" vì `Intl.DateTimeFormat(undefined)` lấy ngôn ngữ trình duyệt; mọi màn khác in 24 giờ "04:38–05:38" | Dùng `formatTimeVn` / `formatDateTimeVn` có sẵn trong `@chargeops/api` (chỉ đổi định dạng hiển thị) | `staff/pages/Dashboard.tsx:33-52` |
| N3 | Vừa | Tổng quan | Card lồng card (mỗi booking/thiết bị/phiếu là card viền nằm trong panel viền), hover có shadow và trượt; chấm `animate-pulse` trang trí cạnh số "Đang sạc" và trong nhãn; nhãn "ĐẦU SẠC" chữ HOA giãn chữ; pill trạng thái có chấm; 4 ô số liệu là card rời cỡ 28px; khối lỗi `rounded-[2rem]` + `shadow-sm` + nút `bg-white` (vỡ ở giao diện tối); panel booking cao cố định nên trống nửa dưới | Hàng chia bằng `divide-hairline`; bỏ chấm pulse (trạng thái đã có pill); "Đầu sạc" chữ thường; `StatusPill`; `MetricStrip`; khối lỗi dùng `ApiErrorState`; bỏ chiều cao cố định | `staff/pages/Dashboard.tsx:229,249,259,318,323,334,343,404,430,520,523,613,662,673,691` |
| N4 | Vừa | Lịch sạc | Eyebrow "BỘ LỌC" chữ HOA 9.5px giãn chữ 0.18em có viền; khung lọc có `shadow-2xs`; cột SĐT toàn "—"; mã booking in nguyên | Bỏ eyebrow (khung lọc tự rõ); bỏ shadow; `CodeText`; cột SĐT: xem "Còn mở" | `staff/pages/StaffBookings.tsx:109,114,223` |
| N5 | Thấp | Thiết bị | Card trụ có `shadow-subtle`; mã cổng tô `text-brand` (màn chuẩn dùng `text-faint`); chuỗi mặc định "CÓ SỰ CỐ" viết HOA | Bỏ shadow; `text-faint`; "Có sự cố" | `staff/pages/StaffChargers.tsx:296,370,376` |
| N6 | Thấp | Lịch sử trạng thái | Mỗi sự kiện là card có shadow + hover; chấm timeline có ring + shadow | Làm phẳng như `shared/equipment/EquipmentStatusHistoryDrawer` (một danh sách, chia hairline) | `staff/features/StaffStatusHistoryDrawer.tsx:157-164` |
| N7 | Thấp | Tổng quan | 16 class màu Tailwind thô | Token | `staff/pages/Dashboard.tsx` |

### 2.5 Tổng số lỗi

| Phân hệ | Cao | Vừa | Thấp | Tổng |
|---|---|---|---|---|
| Dùng chung | 1 | 5 | 3 | 9 |
| Owner | 2 | 4 | 5 | 11 |
| Admin | 1 | 4 | 3 | 8 |
| Staff | 2 | 2 | 3 | 7 |
| **Cộng** | **6** | **15** | **14** | **35** |

---

## 3. Ticket

Thứ tự: **CHUNG-1 làm trước** (một dev, ~0.5–1 ngày). Sau khi CHUNG-1 vào `main`, 3 dev làm song song OWN / ADM / STF. Mỗi ticket ghi rõ file sở hữu; **không ai sửa file ngoài danh sách của mình**. Nếu cần sửa file của nhóm khác, nhắn người sở hữu chứ không tự sửa.

Bảng sở hữu thư mục:

| Nhóm | Sở hữu |
|---|---|
| CHUNG | `chargeops-web/packages/ui/**`, `apps/web/src/shared/**`, `i18n/locales/{vi,en}/{common,tickets,settings,errors}.json` |
| OWN | `apps/web/src/owner/**`, `i18n/locales/{vi,en}/{owner,ownerDashboard}.json` |
| ADM | `apps/web/src/admin/**`, `i18n/locales/{vi,en}/admin.json` |
| STF | `apps/web/src/staff/**`, `i18n/locales/{vi,en}/{staff,staffDashboard}.json` |

Không ai sửa: `packages/api/**`, `packages/auth/**`, `packages/tokens/tokens.css` (bản rà này không cần token mới), `RoleRouter.tsx`, `App.tsx`, `simulator/**`.

### CHUNG-1 · Component mã rút gọn, icon còn thiếu, dọn shared (làm trước)

Gồm C1–C9. File sở hữu:
`packages/ui/src/CodeText.tsx` (mới), `packages/ui/src/index.ts`, `packages/ui/src/icons.tsx`, `packages/ui/src/Avatar.tsx`, `packages/ui/src/StationGallery.tsx`, `apps/web/src/shared/tickets/**`, `apps/web/src/shared/components/ApiErrorCard.tsx`, `ResourceStateCard.tsx`, `PolicyMarkdownViewer.tsx`, `apps/web/src/shared/search/HeaderSearch.tsx`, `apps/web/src/shared/settings/SettingsPage.tsx`, `apps/web/src/shared/nav/PlatformSwitcher.tsx`, `apps/web/src/shared/equipment/EquipmentStatusHistoryDrawer.tsx`, `apps/web/src/shared/legal/LegalPolicies.tsx`, `i18n/locales/{vi,en}/{common,tickets,settings}.json`.

API đề xuất cho `CodeText` (component mới, không đổi prop công khai nào có sẵn):

```tsx
<CodeText value={b.bookingCode || b.bookingId} />           // rút gọn + nút chép
<CodeText value={code} copyable={false} tone="brand" />     // chỉ rút gọn
// props: value: string; head?: number (mặc định 7); tail?: number (4);
//        copyable?: boolean (true); tone?: 'faint' | 'brand' | 'ink'; size?: 'sm' | 'md'
```

Tiêu chí nghiệm thu:
- **Cho** mã `BK-3F9A2C7B1E04D5A6F8B2`, **khi** render `CodeText`, **thì** thấy `BK-3F9A…F8B2` font mono, rê chuột thấy mã đầy đủ (`title`), trình đọc màn hình đọc mã đầy đủ.
- **Cho** mã ngắn `BK-39002`, **khi** render, **thì** hiện nguyên, không có dấu "…".
- **Cho** người dùng bấm nút chép (chuột hoặc Tab + Enter), **khi** bấm, **thì** clipboard có mã đầy đủ, hiện toast "Đã chép mã", sự kiện không làm mở hàng/drawer phía dưới (`stopPropagation`).
- **Cho** UUID 36 ký tự, **khi** render, **thì** hiện `3f9a2c…d41e`.
- **Cho** modal Phân công/Chuyển cấp/Giải quyết phiếu, **khi** mở, **thì** nút đóng là `IconX` có `aria-label`, không còn ký tự `✕` trong `shared/**` và `packages/ui/**`.
- **Cho** trang Hỗ trợ và Cài đặt, **khi** mở, **thì** không còn `ℹ️`, `🇻🇳`, `🇬🇧`.
- **Cho** lệnh grep chữ HOA giãn chữ (`uppercase` + `tracking-`) trong `shared/**`, **khi** chạy, **thì** không còn kết quả.
- **Cho** tên "Lê Thị Mai (Staff)", **khi** Avatar không có ảnh, **thì** hiện "LM".
- **Cho** `icons.tsx`, **khi** import `IconWifi`, `IconCoffee`, `IconShoppingBag`, `IconDroplet`, `IconCreditCard`, `IconParking`, `IconSofa`, `IconUtensils`, **thì** có đủ, cùng nét 1.8 và hệ toạ độ 24×24 như icon cũ.
- **Cho** cả giao diện sáng và tối, **khi** xem các màn trên, **thì** không có màu nào lệch token (không còn `amber-…`, `emerald-…` trong file thuộc ticket).
- `npm run build` trong `chargeops-web` qua.

### OWN-1 · Mã booking gọn ở Đặt chỗ và Tài chính (O1, O4)

Phụ thuộc CHUNG-1. File sở hữu: `owner/features/bookings/BookingTable.tsx`, `BookingCards.tsx`, `BookingDetailDrawer.tsx`, `owner/features/revenue/FinanceLedgerTab.tsx`, `OwnerRefundsTab.tsx`, `TxTable.tsx`, `ReceiptsDrawer.tsx`, `RefundAttemptsDrawer.tsx`.

- **Cho** danh sách Đặt chỗ có mã 23 ký tự, **khi** xem ở 1440px, **thì** cột Mã ≤ 130px, mã hiện dạng rút gọn mono, cột Tài xế không bị cắt.
- **Cho** booking không có `bookingCode`, **khi** xem, **thì** UUID cũng hiện dạng rút gọn, không tràn hàng.
- **Cho** người dùng bấm vào mã, **khi** bấm nút chép, **thì** chép mã đầy đủ và **không** mở drawer; bấm vào chỗ khác của hàng vẫn mở drawer như cũ.
- **Cho** drawer chi tiết booking, **khi** mở, **thì** tiêu đề hiện mã rút gọn 13px mono + nút chép + pill trạng thái.
- **Cho** sổ đối chiếu Tài chính, **khi** tiền hoàn bằng 0, **thì** ô hiện "—" màu `text-faint`, không đỏ; mọi số tiền qua `formatVnd`/`formatVndCompact`.
- Ô tìm kiếm vẫn tìm theo mã đầy đủ (không đổi logic lọc).

### OWN-2 · Màn Nhân viên bỏ emoji, theo chuẩn (O2)

File sở hữu: `owner/pages/Staff.tsx`, `owner/features/staff/StaffCapabilityMatrix.tsx`, `owner/features/staff/StaffAssignForm.tsx`, `owner/features/staff/StaffInvitationsTable.tsx`.

- **Cho** trang Nhân viên, **khi** mở, **thì** không còn emoji; ghi chú thu hồi là `Banner status="info"` (icon `IconInfoCircle`).
- **Cho** mỗi nhân viên, **khi** xem, **thì** dòng meta ngăn bằng `·`, nhãn "Đang trực" là `StatusPill tone="good"`, không có chấm trang trí trước tên trạm.
- **Cho** ma trận quyền ở 1440px và 1024px, **khi** xem, **thì** tiêu đề cột "Chủ trạm", "Nhân viên" nằm trên một dòng.
- **Cho** các card trong màn, **khi** xem, **thì** không có `shadow-*` (chỉ viền 1px).

### OWN-3 · Tổng quan owner theo chuẩn (O3)

File sở hữu: `owner/pages/OwnerDashboard.tsx`, `owner/features/revenue/OwnerFinanceCharts.tsx`, `i18n/locales/{vi,en}/ownerDashboard.json`.

- **Cho** Tổng quan, **khi** mở, **thì** hai hàng số liệu dùng `MetricStrip`/`MetricCard` như màn Trụ sạc.
- **Cho** Tổng quan, **khi** đếm nút "Làm mới", **thì** chỉ còn 1 (ở header).
- **Cho** bộ lọc trạm + 7/30 ngày, **khi** xem, **thì** không còn khung viền bao quanh.
- **Cho** mọi số tiền trên màn, **khi** xem, **thì** cùng một định dạng `₫3.360.000` (qua `formatVnd`).
- **Cho** bảng xếp hạng trạm, **khi** xem, **thì** các hàng chia bằng hairline, không có card con viền, thanh tiến độ không có nền xám đầy, không gradient.

### OWN-4 · Icon thay emoji/ký tự ở Trạm, Giá, các modal; dọn màn chuẩn (O5–O11)

Phụ thuộc CHUNG-1 (icon tiện ích). File sở hữu: `owner/features/stations/StationDetailDrawer.tsx`, `AmenitiesModal.tsx`, `ChangeOperationalStatusModal.tsx`, `StationSummary.tsx`, `StationTimelineModal.tsx`, `owner/features/pricing/OperatingHoursStep.tsx`, `PricingConfirmModal.tsx`, `owner/features/revenue/OwnerRefundRetryModal.tsx`, `owner/features/chargers/ChargerStatusGuide.tsx`, `ChargerStatsStrip.tsx`, `ChargerTable.tsx`, `owner/features/bookings/BookingSummaryStrip.tsx`, `owner/pages/License.tsx`, `owner/pages/Assistant.tsx`, `owner/features/assistant/PolicyPromptLibrary.tsx`, `i18n/locales/{vi,en}/owner.json`.

- **Cho** drawer trạm tab Giờ & tiện ích và modal Tiện ích, **khi** mở, **thì** mỗi tiện ích hiện icon từ `@chargeops/ui`, không còn emoji. Bảng ánh xạ đặt trong owner; `AMENITY_EMOJI` trong `packages/api` giữ nguyên.
- **Cho** mục điều kiện hiển thị, **khi** đạt/chưa đạt, **thì** hiện `IconCheckCircle` màu `good` / `IconX` màu `bad` + chữ, chuỗi i18n không còn `✓ ✗`.
- **Cho** grep `[✕✓✗→↗▼]` và emoji trong `owner/**` và `owner.json`, **khi** chạy, **thì** không còn kết quả (trừ comment code).
- **Cho** grep `#[0-9a-f]{6}` và `(emerald|amber|slate|red|green)-[0-9]` trong file của ticket, **khi** chạy, **thì** không còn kết quả.
- **Cho** màn Trụ sạc, **khi** so ảnh trước/sau, **thì** bố cục, cỡ chữ, khoảng cách **không đổi**; chỉ khác icon mở/đóng hướng dẫn trạng thái và chuỗi mô tả không còn "—".

### ADM-1 · Tổng quan admin bỏ card lồng card (A1)

File sở hữu: `admin/pages/Dashboard.tsx`, `i18n/locales/{vi,en}/admin.json` (chỉ khóa `dashboard.*`; khóa khác thuộc ADM-3, cùng một dev nên không xung đột).

- **Cho** panel Hồ sơ chờ duyệt và Khiếu nại, **khi** xem, **thì** mỗi mục là một hàng chia bằng hairline, không có viền riêng; mô tả khiếu nại không có hộp viền đỏ.
- **Cho** 4 ô đầu trang, **khi** xem, **thì** dùng `MetricStrip`.
- **Cho** grep `[✓↓→]` trong `admin/pages/Dashboard.tsx` và khóa `dashboard.*`, **khi** chạy, **thì** không còn; thay bằng icon `@chargeops/ui`.
- **Cho** các liên kết "Xem tất cả", **khi** xem, **thì** cùng màu `text-brand`.
- Hành vi bấm (mở hồ sơ, mở khiếu nại, cuộn xuống hàng đợi) giữ nguyên.

### ADM-2 · Hoàn tiền và mã giao dịch (A3, A4)

Phụ thuộc CHUNG-1. File sở hữu: `admin/features/refunds/RefundQueueTab.tsx`, `RefundExecutionDrawer.tsx`, `RefundAttemptTimeline.tsx`, `admin/features/licenses/LicenseDetailDrawer.tsx`.

- **Cho** hàng đợi hoàn tiền, **khi** xem, **thì** không còn `bg-gradient-*`, không còn `rounded-[18px]`; 4 ô số liệu là `MetricStrip`.
- **Cho** mã booking/hoàn tiền dài, **khi** xem trong bảng và drawer, **thì** hiện bằng `CodeText`.
- **Cho** grep màu Tailwind thô trong 4 file trên, **khi** chạy, **thì** không còn kết quả.

### ADM-3 · Người dùng, ký tự làm icon, chữ hoa, màu thô (A2, A5–A8)

File sở hữu: `admin/pages/Users.tsx`, `admin/features/users/UserDetailDrawer.tsx`, `admin/pages/PolicyKB.tsx`, `admin/pages/Observability.tsx`, `admin/pages/ProhibitedTerms.tsx`, `admin/pages/Stations.tsx`, `admin/pages/Approvals.tsx`, `admin/pages/Provisioning.tsx`, `admin/features/licenses/LicenseHistoryDrawer.tsx`, `admin/features/prohibited-terms/TermHistoryDrawer.tsx`, `TermUpsertModal.tsx`, `admin/features/stations/StationDetailDrawer.tsx`, `StationProvisioningWorkspace.tsx`, `i18n/locales/{vi,en}/admin.json` (trừ khóa `dashboard.*`).

- **Cho** trang Người dùng, **khi** xem, **thì** nhãn vai trò là `StatusPill` chữ thường đầu câu, không giãn chữ, tối đa 3 tone.
- **Cho** grep `uppercase` trong `admin/**`, **khi** chạy, **thì** không còn kết quả.
- **Cho** grep `[✕✓→↗↑]` trong file của ticket và `admin.json`, **khi** chạy, **thì** không còn (giữ ký hiệu "→" chỉ khi nằm trong dữ liệu người dùng nhập).
- **Cho** tiêu đề trang Trạm sạc, **khi** xem, **thì** là "Quản lý trạm & trụ sạc"; nhãn "Trụ / cổng sạc" chỉ ở tiêu đề cột.
- **Cho** grep hex và màu Tailwind thô trong `PolicyKB.tsx`, `Observability.tsx`, `Users.tsx`, **khi** chạy, **thì** không còn.

### STF-1 · Thiết bị: icon thay ký tự, nút đúng nghĩa (N1, N5, N6)

File sở hữu: `staff/pages/StaffChargers.tsx`, `staff/features/StaffStatusChangeDialog.tsx`, `staff/features/StaffStatusHistoryDrawer.tsx`, `i18n/locales/{vi,en}/staff.json`.

- **Cho** màn Thiết bị, **khi** xem, **thì** không nút nào bắt đầu bằng "→"; nút có icon theo trạng thái đích (`IconPause` / `IconWrench` / `IconPlay`) và nhãn "Ngoại tuyến" / "Bảo trì" / "Sẵn sàng".
- **Cho** một cổng sạc bình thường, **khi** xem hàng của nó, **thì** chỉ có **một** nút tông đỏ ("Báo sự cố"); nút đổi trạng thái là `secondary`.
- **Cho** đầu mỗi trụ, **khi** xem, **thì** icon là `IconBolt` (khớp menu "Thiết bị").
- **Cho** dialog đổi trạng thái và drawer lịch sử, **khi** mở, **thì** mũi tên giữa trạng thái cũ/mới là `IconArrowRight`; lịch sử là một danh sách chia hairline, không card có shadow.
- **Cho** card trụ, **khi** xem, **thì** không có shadow; mã cổng `text-faint`; chuỗi "Có sự cố" viết thường.
- Luồng xác nhận đổi trạng thái, chặn khi có sự cố, mở sự cố: giữ nguyên.

### STF-2 · Tổng quan nhân viên (N2, N3, N7)

File sở hữu: `staff/pages/Dashboard.tsx`, `i18n/locales/{vi,en}/staffDashboard.json`.

- **Cho** trình duyệt đặt ngôn ngữ en-US, **khi** mở Tổng quan, **thì** giờ vẫn hiện 24 giờ "21:41–22:41" theo giờ Việt Nam.
- **Cho** các danh sách Lịch đặt chỗ / Thiết bị cần kiểm tra / Yêu cầu hỗ trợ, **khi** xem, **thì** mỗi mục là hàng chia hairline trong panel, không viền riêng, không shadow khi hover.
- **Cho** màn, **khi** xem, **thì** không có `animate-pulse`, không chữ HOA giãn chữ, không `bg-white` literal, không `rounded-[2rem]`; khối lỗi dùng `ApiErrorState`.
- **Cho** 4 ô số liệu, **khi** xem, **thì** dùng `MetricStrip` (giá trị 20px như màn chuẩn).
- **Cho** giao diện tối, **khi** xem trạng thái lỗi, **thì** nút "Thử lại" đọc được (không nền trắng).

### STF-3 · Lịch sạc (N4)

Phụ thuộc CHUNG-1. File sở hữu: `staff/pages/StaffBookings.tsx`.

- **Cho** màn Lịch sạc, **khi** xem, **thì** không còn eyebrow "BỘ LỌC"; khung lọc không shadow.
- **Cho** mã booking dài, **khi** xem, **thì** hiện bằng `CodeText`, bấm chép không mở chi tiết.

---

## 4. Ràng buộc chung cho dev

1. **Chỉ đổi giao diện.** Không đổi logic, gọi API, query key, state, route, điều kiện hiển thị theo quyền, tên prop công khai của component có sẵn, hay test logic. Thêm prop/component mới được (ví dụ `CodeText`), không đổi nghĩa prop cũ.
2. Không sửa `packages/api/**` (kể cả `formatVnd` và `AMENITY_EMOJI`), `packages/auth/**`, `packages/tokens/tokens.css`. Cần token mới thì hỏi Thắng trước.
3. Chỉ sửa file trong danh sách sở hữu của ticket. Chuỗi i18n: sửa **cả `vi` và `en`** cùng lúc, chỉ trong file JSON của nhóm mình.
4. Chỉ dùng icon từ `@chargeops/ui`. Không thêm thư viện icon, không vẽ SVG riêng trong màn (icon mới chỉ thêm vào `packages/ui/src/icons.tsx` qua CHUNG-1).
5. Không emoji, không ký tự `✓ ✗ ✕ → ↗ ↓ ▼ ℹ️` làm icon, không gạch ngang dài "—" trong câu chữ hiển thị (ô trống trong bảng vẫn dùng "—" như hiện tại).
6. Một lớp viền (`DESIGN_SYSTEM.md` §6), không shadow trang trí, không gradient, bo góc theo `rounded-card / rounded-ctl / rounded-full`.
7. Mỗi PR đính ảnh trước/sau ở 1440×900, **cả giao diện sáng và tối**, và 390px nếu màn có bản mobile (Đặt chỗ có `BookingCards`).
8. Trước khi commit: `npm run build` trong `chargeops-web`; theo `CLAUDE.md` chạy `gitnexus_impact` cho component sửa và `gitnexus_detect_changes()` để chắc chỉ đụng phạm vi mong đợi.

---

## 5. Phần chưa xem tận mắt

- **Dữ liệu thật**: chạy chế độ mock. Mã booking mock ngắn (`BK-39002`), nên độ dài thật (23 ký tự, hoặc UUID 36 ký tự khi thiếu mã) suy từ mã backend, **chưa thấy trên màn hình**. Dev OWN-1 nên thử bằng cách tạm đổi dữ liệu mock ở máy mình (không commit).
- **Phần dưới màn hình**: ảnh chỉ lấy được viewport đầu. Phần dưới Tổng quan owner/staff, bảng xếp hạng, panel Yêu cầu hỗ trợ của staff rà bằng code.
- **Drawer và modal**: chưa mở bằng trình duyệt (chi tiết booking, chi tiết trạm, tiện ích, đổi trạng thái, lịch sử, hoàn tiền, giấy phép, từ cấm, phiếu hỗ trợ). Tất cả lỗi ở đó lấy từ code, có số dòng.
- **Mobile 390px**: chưa chụp.
- **Keycloak/backend thật**: không chạy; không xem màn đăng nhập.
- **Ảnh giao diện tối là ảnh chính** (giao diện đang lưu trong trình duyệt). Giao diện sáng chụp 6 màn đại diện.

## 6. Câu hỏi cho Thắng

1. "Màn nhân viên dùng emoji": mã nguồn **phân hệ staff** không có emoji Unicode. Emoji thật (`ℹ️`) nằm ở màn **Nhân viên của owner**; phía staff là ký tự mũi tên "→" trên các nút. Bản rà xử lý cả hai (OWN-2 và STF-1). Nếu Thắng nhìn thấy emoji ở chỗ khác (ví dụ trình giả lập `/simulator` có nhiều emoji 🟢⚡🏁), báo lại để thêm ticket; `/simulator` hiện nằm ngoài 3 phân hệ.
2. Cột SĐT ở Lịch sạc staff luôn "—" với dữ liệu mock. Ẩn cột khi không có số nào là đổi điều kiện hiển thị; cần Thắng đồng ý thì mới đưa vào STF-3.
3. Định dạng tiền: hiện `formatVnd` in `₫156.000` (ký hiệu đứng trước), còn `DESIGN_SYSTEM.md` ghi `45.000đ`. Ticket chỉ thống nhất về `formatVnd`; muốn đổi sang `đ` đứng sau thì đó là việc riêng trong `packages/api`.
