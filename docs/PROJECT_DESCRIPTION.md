# Mo ta du an `nlabs_vite`

## Tom tat ngan

`nlabs_vite` la mot monorepo frontend cho he thong **GTMS Dashboard**. Dua tren cau truc route, ten module, lop API va tai lieu noi bo, du an nay dang huong toi bai toan **van hanh doanh nghiep tour/du lich theo mo hinh multi-tenant**.

Day khong phai la mot website public. Day la **backoffice/dashboard noi bo** de van hanh san pham du lich, booking, reservation, guide, cong suat, gia, hoa hong va tai chinh lien quan.

## Du an nay dang lam gi

He thong hien tai bao phu nhieu nhom nghiep vu:

- **Quan ly san pham/dich vu du lich**: service catalog, service profiles, content settings, service groups, areas, suppliers, gallery, highlights, descriptions, inclusions/exclusions, product variants.
- **Van hanh booking va itinerary**: bookings, service catalog, tour programs, itinerary details, booking details.
- **Quan ly reservation va allotment/capacity**: reservations, allotments, allotment batches, stock, available seats, capacity seasons, capacity exceptions, time slices.
- **Dieu phoi huong dan vien**: guide profiles, guide characteristics, guide availability, guide assignments, guide reservations, work areas, expertises, specializations, languages.
- **Tai chinh van hanh**: invoices, invoice creation/preview, payrolls, payroll entries, payments, float accounts, cash advance.
- **Kenh ban va doi tac**: resellers, channel profiles, commission schemes, price profiles, price lists, price checker.
- **Tich hop he thong ngoai**: Bokun integration, PUDO management.
- **Quan tri he thong**: tenant settings, team members, general settings, document types, change logs, executive reports.

## Ket luan nghiep vu

Neu mo ta bang ngon ngu don gian, workspace nay dang xay dung:

> Mot nen tang quan tri van hanh tour/dich vu du lich cho doanh nghiep, giup quan ly tu cau hinh san pham va gia ban den booking, dieu phoi guide, cong suat cho, invoice, payroll va bao cao.

## Cac app trong workspace

- `apps/vite-web`: app chinh. Day la dashboard React/Vite co route file-based, phan quyen theo tenant va nhieu man hinh nghiep vu.
- `apps/change-password`: app nho tach rieng de doi mat khau bang Supabase Auth.
- `@acme/*`: cac package dung chung cho UI, eslint, prettier, tsconfig va framework support.

## Kien truc ky thuat hien tai

Workspace dang di theo huong:

- **Monorepo** voi `pnpm workspace` + `Turborepo`.
- **Frontend chinh** dung `React 19`, `TypeScript`, `Vite`.
- **Routing** dung `TanStack Router`.
- **Data fetching/state server** dung `@tanstack/react-query`.
- **Lop API trong frontend** dung `tRPC`.
- **Nguon du lieu chinh** la `Supabase`:
  - Auth cho dang nhap va doi mat khau.
  - Database/PostgREST/RPC trong schema `api`.
  - Storage cho file, gallery, receipts, documents.
- **Validation va form** dung `zod` + `react-hook-form`.
- **UI styling** dung `Tailwind CSS` va package UI dung chung trong `@acme/ui`.

## Kieu to chuc code

Mot pattern rat ro trong repo nay la:

- Route nam trong `apps/vite-web/src/app/...`
- Logic API duoc dat gan route trong thu muc `_services/`
- `apps/vite-web/src/api/root.ts` la noi gom cac router
- Quyen truy cap duoc dieu khien bang `tenant permissions`

Tai lieu `docs/api-integration-guide.md` xac nhan ro rang rang project dang theo model **UI route + API colocated services**.

## Dau hieu cho thay day la nen tang travel operations

Nhung ten module sau cho thay domain cua san pham kha ro:

- `tour-programs`
- `service-catalog`
- `bookings`
- `reservations`
- `allotments`
- `stock`
- `guide-assignments`
- `guide-profiles`
- `resellers`
- `price-commsions`
- `bokun`

Vi vay, ket luan hop ly nhat la: day la **dashboard van hanh cho cong ty tour / travel operator / doanh nghiep ban dich vu du lich**.

## Muc do hoan thien hien tai

Workspace cho thay du an dang duoc phat trien tiep:

- Da co rat nhieu module nghiep vu da duoc dung route va API.
- Da co test o mot so khu vuc (`vitest`, `playwright`).
- Van con cac file `README`, `PLAN`, `todo` trong mot so module, cho thay nhieu phan dang duoc mo rong tiep.

## Ghi chu ve muc do chac chan

Nhung diem sau la **chac chan tu code**:

- Day la monorepo frontend.
- App chinh la `GTMS Dashboard`.
- Co multi-tenant, permission-based access, tRPC, React Query, Supabase.
- Co day du module ve services, bookings, guides, pricing, invoices, payrolls, reports.

Nhung diem sau la **suy luan hop ly tu ten module va cau truc repo**:

- San pham huong den nganh tour/du lich/travel operations.
- Dashboard nay co the duoc dung cho travel operator hoac don vi dieu hanh tour, thay vi mot CRM tong quat.

## Mot cau mo ta de dung ngay

`nlabs_vite` la monorepo frontend cho GTMS Dashboard, mot he thong backoffice multi-tenant dung de quan ly van hanh tour/dich vu du lich, bao gom cau hinh san pham, booking, reservation, allotment/capacity, dieu phoi guide, pricing/commission, invoice, payroll va bao cao.
