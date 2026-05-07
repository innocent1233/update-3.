# Plan: Bring all Solo features to logged-in Sub-Admins (cloud-backed)

## Goal

When a sub-admin logs in at `/saas`, they should land in the **full Solo UI** (Dashboard, Students, Monthly Dues, Seat Map, Reports, Backup, Settings) — but every read/write goes to **Firebase Firestore**, scoped to their own lab. Solo mode (no login, localStorage) stays untouched for offline users.

## Why this approach

The Solo pages (`Dashboard.tsx`, `Students.tsx`, `MonthlyDues.tsx`, `SeatMap.tsx`, `Reports.tsx`, `Backup.tsx`, `Settings.tsx`) all consume one clean API: `useStudyLab()`. We make that context **swap its data source based on which route mounted it** — localStorage for `/solo`, Firestore for `/saas/lab`. Pages don't change. Sidebar doesn't change. Just the data layer.

---

## 1. Make `StudyLabContext` data-source-aware

**File:** `src/context/StudyLabContext.tsx`

Add an optional `source` prop to the provider:

```tsx
<StudyLabProvider source="local" />     // current Solo behavior
<StudyLabProvider source="firebase" subAdminUid={uid} />  // new SaaS behavior
```

Keep the same exposed API (`students`, `addStudent`, `updateStudent`, `addPayment`, `bulkAddPayment`, `settings`, `updateSettings`, `importData`, derived `stats`, helpers) so **no page needs changes**.

### Internal logic

- **source="local"** → exactly today's behavior (localStorage via `getStudents`/`saveStudents`/`getSettings`/`saveSettings`).
- **source="firebase"** → load + persist via Firestore:
  - On mount: `onSnapshot(query(collection(db,"students"), where("subAdminUid","==",uid)))` for live students.
  - On mount: `onSnapshot(doc(db,"subAdmins",uid))` to derive `settings` from the sub-admin doc (`labName`, `totalSeats`, `customOverdueThreshold`, `customLateFee`, etc.).
  - Mutations call Firestore (`setDoc`/`updateDoc`/`deleteDoc`) instead of `setStudents`. Local state updates via the snapshot listener.

### Data mapping (Firestore ⇄ Solo `Student` shape)

The Solo pages expect:
```
Student { id, name, phone, email, monthlyFee, joiningDate, status: "Active"|"Inactive", seat?, pin?, payments: Payment[] }
Payment { id, date, amount, mode, notes, lateFee? }
```

Firestore `SaasStudent` has different field names. We add **two pure mapper functions** in a new file `src/lib/saas/mappers.ts`:
- `saasStudentToSolo(s: SaasStudent): Student` — `uid`→`id`, `seatNumber`→`seat`, `status: "active"`→`"Active"`, `pinHash`→`pin`, `payments[].month`+`paidDate`→`Payment.date`, etc.
- `soloPaymentToSaas(p: Omit<Payment,"id">, fee: number): SaasPayment` — synth `month` from date, `receiptId`, etc.

This isolates all field-name translation in one tested place.

### Settings mapping

Sub-admin settings live partly on the `subAdmins/{uid}` doc. The context's `settings` object is composed from:
- `labName`, `totalSeats` → from `subAdminDoc`
- `overdueDays` → `customOverdueThreshold ?? 5`
- `lateFee.amount` → `customLateFee ?? 0`, `lateFee.enabled` → derived
- `dueDate`, `notifications`, `studentPortalEnabled` → stored on a new sub-doc `subAdmins/{uid}/meta/settings` (single doc) so we don't bloat the main sub-admin record

`updateSettings()` writes the relevant fields back to whichever doc owns them.

## 2. Wire up the SaaS sub-admin routes to use Solo's UI

**File:** `src/App.tsx`

Replace the `/saas/lab` block:

```tsx
<Route path="/saas/lab" element={
  <SaasLayout requireRole="subAdmin">
    {/* SaasLayout renders <Outlet/>; we wrap it with a Firebase-mode provider */}
  </SaasLayout>
}>
  <Route element={<SaasStudyLabBridge />}>  {/* new tiny component */}
    <Route element={<AppLayout />}>          {/* reuse Solo's sidebar layout */}
      <Route index element={<Dashboard />} />
      <Route path="students" element={<Students />} />
      <Route path="monthly-dues" element={<MonthlyDues />} />
      <Route path="seat-map" element={<SeatMap />} />
      <Route path="reports" element={<Reports />} />
      <Route path="backup" element={<SaasBackup />} />   {/* keep cloud-aware backup */}
      <Route path="settings" element={<SettingsPage />} />
    </Route>
  </Route>
</Route>
```

`SaasStudyLabBridge` (new, ~15 lines) reads `subAdmin.uid` from `useSaasAuth()` and renders:
```tsx
<StudyLabProvider source="firebase" subAdminUid={subAdmin.uid}>
  <Outlet />
</StudyLabProvider>
```

Also remove the **outer** `<StudyLabProvider>` from `App.tsx` (currently wraps everything) and instead place it explicitly:
- Around the `/solo` routes as `<StudyLabProvider source="local">`
- Around the `/saas/lab` routes as `<StudyLabProvider source="firebase" subAdminUid={uid}>` (via the bridge above)

This guarantees Solo never touches Firestore and SaaS never touches localStorage.

## 3. Fix `AppLayout` sidebar nav to be route-aware

**File:** `src/components/AppLayout.tsx`

Currently nav URLs are hardcoded to `/solo/*`. Change to use the current base path so the same layout renders correct links under `/saas/lab/*` too:

```tsx
const base = location.pathname.startsWith("/saas/lab") ? "/saas/lab" : "/solo";
const navItems = [
  { title: "Dashboard", url: base, icon: LayoutDashboard },
  { title: "Students", url: `${base}/students`, ... },
  // ...etc
];
```

`end={item.url === base}` for the dashboard active state.

## 4. Login redirect

**File:** `src/pages/saas/SaasLogin.tsx`

After a successful sub-admin login, redirect to `/saas/lab` (which now lands on the full Dashboard). Already does this — just verify.

## 5. SaaS-aware Backup page

**File:** `src/pages/saas/SaasBackup.tsx` (already exists)

Keep this version mounted at `/saas/lab/backup` instead of Solo's `Backup.tsx`. It already handles Firestore export/import correctly. The Solo `Backup.tsx` stays at `/solo/backup`.

## 6. Solo mode untouched

- `/` → still shows `ModeSelect` (Solo vs SaaS).
- `/solo/*` → still works exactly as today, localStorage, no login.
- Existing `/saas/admin` (super-admin) routes unchanged.

---

## Files created

- `src/lib/saas/mappers.ts` — Firestore ⇄ Solo type converters

## Files modified

- `src/context/StudyLabContext.tsx` — add `source` + `subAdminUid` props, branch internal data layer
- `src/App.tsx` — restructure providers, mount Solo pages under `/saas/lab/*`, add `SaasStudyLabBridge`
- `src/components/AppLayout.tsx` — base-path-aware nav links

## Files NOT touched (this is the win)

- `src/pages/Dashboard.tsx`, `Students.tsx`, `MonthlyDues.tsx`, `SeatMap.tsx`, `Reports.tsx`, `Settings.tsx` — work as-is for both modes
- All Solo localStorage code in `src/lib/store.ts` — unchanged
- Existing `/saas/admin` super-admin pages — unchanged

## Files to remove/retire

- `src/pages/saas/SubAdminDashboard.tsx` — replaced by Solo's full Dashboard. (Keep file for now, just unmount; safe to delete after verification.)
- `src/pages/saas/SaasReports.tsx` — replaced by Solo's `Reports.tsx`. Same.

---

## Risks & how they're handled

| Risk | Mitigation |
|---|---|
| Firestore listener fires repeatedly during writes, causing flicker | Use `onSnapshot` with optimistic local cache; mutations don't `setState` directly — listener is single source of truth |
| Field-name mismatch between `SaasStudent` and `Student` causes crashes | All translation in one place: `mappers.ts`. Add unit-test-ready pure functions. |
| Sub-admin's settings don't fit cleanly on `subAdminDoc` | Spillover stored in `subAdmins/{uid}/meta/settings` sub-doc |
| Two `StudyLabProvider` mounts (one per route tree) cause stale state | Each provider scoped to its route subtree — they're never both mounted at once |
| Firestore rules block sub-admin writes | Rules in `FIREBASE_SETUP.md` already allow `request.auth.uid == subAdminUid` writes on `students`. Verify sub-admin doc updates allowed too. |

## What you'll see after

1. Visit `/` → Mode picker.
2. Pick **SaaS** → log in as sub-admin (email + 4-digit passcode).
3. Land on `/saas/lab` → **full Dashboard** with sidebar (Students, Monthly Dues, Seat Map, Reports, Backup, Settings) — every page reading and writing to Firebase, scoped to your lab.
4. Two sub-admins logged in from different devices see only their own data.
5. Solo users at `/solo` are unaffected — still offline, still localStorage.
