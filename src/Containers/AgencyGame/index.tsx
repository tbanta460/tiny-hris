'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Banknote, BriefcaseBusiness, HeartHandshake, ShieldCheck } from 'lucide-react';
import GameShell from '@/Components/GameShell';
import GameButton from '@/Components/GameButton';
import GameStatCard from '@/Components/GameStatCard';
import GameBadge from '@/Components/GameBadge';
import ProgressBar from '@/Components/ProgressBar';
import { useAgencyStore } from '@/Stores/useAgencyStore';
import { useSettingStore } from '@/Stores/useSettingStore';
import {
  AttendanceReviewStatus, AttendanceStatus, EmployeeRole, EmployeeStatus, GenderType,
  MaritalStatus, PayrollComponentType, QuestCategory, QuestStatus,
  type GameSnapshot, type AttendanceView, type ContractEmployee,
} from '@/server/game/models';
import type { GameStats } from '@/Types/game';

type View = 'dashboard' | 'attendance' | 'time-management' | 'employee-activity' | 'payroll' | 'recruitment' | 'company-progress';
const panel = 'rounded-3xl border border-border bg-game-panel/85 p-5 sm:p-6';
const item = 'rounded-2xl border border-border bg-game-panel-soft p-4';
const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className={panel}><h2 className="mb-4 text-xl font-black">{title}</h2>{children}</section>;
}
function Empty({ children }: { children: ReactNode }) {
  return <p className="py-5 text-sm leading-6 text-muted-foreground">{children}</p>;
}
function AttendanceTable({ records, busy, review, t }: {
  records: AttendanceView[]; busy: boolean;
  review: (id: number, status: string, notes: string) => void;
  t: (id: string, en: string) => string;
}) {
  const [notes, setNotes] = useState<Record<number, string>>({});
  return <div className="space-y-3">{records.map((record) => <article className={item} key={record.id}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><Link className="font-black text-primary hover:underline" href={`/employee-activity/${record.employee.id}`}>{record.employee.fullName}</Link>
        <p className="mt-1 text-sm text-muted-foreground">{t('Hari', 'Day')} {record.contractDay} · {record.attendanceDate.slice(0, 10)} · {record.clockInTime ?? '—'} → {record.clockOutTime ?? '—'}</p>
        <p className="mt-1 text-xs text-muted-foreground">{t('Terlambat', 'Late')}: {record.lateMinutes} min · {t('Pulang awal', 'Early leave')}: {record.earlyLeaveMinutes} min</p>
      </div><div className="flex flex-wrap gap-2"><GameBadge variant={record.status === AttendanceStatus.Present ? 'success' : 'warning'}>{AttendanceStatus[record.status]}</GameBadge>
        <GameBadge>{AttendanceReviewStatus[record.reviewStatus]}</GameBadge></div>
    </div>
    {record.reviewStatus === AttendanceReviewStatus.NotReviewed ? <div className="mt-4 flex flex-wrap gap-2">
      <input aria-label={t(`Catatan untuk ${record.employee.fullName}`, `Notes for ${record.employee.fullName}`)} value={notes[record.id] ?? ''} maxLength={2000}
        onChange={(event) => setNotes((old) => ({ ...old, [record.id]: event.target.value }))}
        className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm" placeholder={t('Catatan review (opsional)', 'Review notes (optional)')} />
      <GameButton disabled={busy} variant="success" onClick={() => review(record.id, 'Approved', notes[record.id] ?? '')}>{t('Setujui', 'Approve')}</GameButton>
      <GameButton disabled={busy} variant="danger" onClick={() => review(record.id, 'Rejected', notes[record.id] ?? '')}>{t('Tolak', 'Reject')}</GameButton>
      <GameButton disabled={busy} variant="secondary" onClick={() => review(record.id, 'NeedsCorrection', notes[record.id] ?? '')}>{t('Perlu koreksi', 'Needs correction')}</GameButton>
    </div> : record.notes ? <p className="mt-3 text-sm text-muted-foreground">{record.notes}</p> : null}
  </article>)}</div>;
}
function EmployeeProfile({ employee, snapshot, t }: { employee: ContractEmployee; snapshot: GameSnapshot; t: (id: string, en: string) => string }) {
  const [tab, setTab] = useState('overview');
  const tabs = ['overview', 'attendance', 'payroll', 'quests'];
  const payroll = snapshot.payroll.find((row) => row.contractEmployeeId === employee.id);
  return <>
    <Section title={employee.fullName}>
      <Link href="/employee-activity" className="text-sm font-bold text-primary">← {t('Daftar karyawan', 'Employee list')}</Link>
      <p className="mt-3 text-muted-foreground">{EmployeeRole[employee.skill]} · {EmployeeStatus[employee.employeeStatus]} · {employee.employeeId}</p>
      <div className="mt-4 flex flex-wrap gap-2">{tabs.map((name) => <GameButton key={name} variant={tab === name ? 'primary' : 'secondary'} onClick={() => setTab(name)}>{name}</GameButton>)}</div>
    </Section>
    {tab === 'overview' ? <Section title={t('Profil & statistik', 'Profile & stats')}>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[
        ['Email', employee.email], ['Phone', employee.phoneNumber], ['Date of birth', employee.dateOfBirth?.slice(0, 10) ?? '—'],
        ['Gender', GenderType[employee.gender]], ['Marital status', MaritalStatus[employee.maritalStatus]],
        ['Address', employee.address], ['City', employee.city], ['Country', employee.country], ['Identity number', employee.idCardNumber],
        ['Joined', employee.joinDate.slice(0, 10)], ['Base pay', money(employee.basePay)],
        ['Mood', employee.mood], ['Skill score', employee.skillScore], ['Discipline', employee.discipline],
        ['Energy', employee.energy], ['Loyalty', employee.loyalty], ['Trust', employee.trust],
        ['Resentment', employee.resentment], ['Workload', employee.workLoad], ['Attendance risk', employee.attendanceRisk],
      ].map(([label, value]) => <div className={item} key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words font-bold">{value}</dd></div>)}</dl>
    </Section> : null}
    {tab === 'attendance' ? <Section title={t('Riwayat absensi', 'Attendance history')}>
      {snapshot.attendance.filter((record) => record.contractEmployeeId === employee.id).map((record) => <p className="border-b border-border py-3 text-sm" key={record.id}>
        {record.attendanceDate.slice(0, 10)} · {AttendanceStatus[record.status]} · {record.clockInTime ?? '—'} → {record.clockOutTime ?? '—'} · {AttendanceReviewStatus[record.reviewStatus]}
      </p>)}{!snapshot.attendance.some((record) => record.contractEmployeeId === employee.id) ? <Empty>{t('Belum ada absensi.', 'No attendance yet.')}</Empty> : null}
    </Section> : null}
    {tab === 'payroll' ? <Section title={t('Preview payroll terbaru', 'Latest payroll preview')}>
      {payroll ? <><p className="mb-4 text-2xl font-black text-game-cash">{money(payroll.netPay)}</p><p>{t('Gaji pokok', 'Base pay')}: {money(payroll.basePay)} · {t('Potongan', 'Deductions')}: {money(payroll.totalDeduction)}</p>
        {payroll.components.map((component) => <p className="mt-3 text-sm text-muted-foreground" key={component.payrollComponentId}>{component.payrollName} · {money(component.amount)} · {component.notes}</p>)}
      </> : <Empty>{t('Generate absensi terlebih dahulu.', 'Generate attendance first.')}</Empty>}
    </Section> : null}
    {tab === 'quests' ? <Section title={t('Quest kontrak', 'Contract quests')}>{snapshot.quests.map((quest) => <div className="border-b border-border py-3" key={quest.id}><p className="font-bold">{quest.title}</p><p className="text-sm text-muted-foreground">{quest.currentValue}/{quest.targetValue} · {QuestStatus[quest.questStatus]}</p></div>)}</Section> : null}
  </>;
}

export default function AgencyGame({ view = 'dashboard', employeeId }: { view?: View; employeeId?: string }) {
  const { snapshot, loading, busy, error, load, act } = useAgencyStore();
  const language = useSettingStore((state) => state.language);
  const t = (id: string, en: string) => language === 'id' ? id : en;
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  useEffect(() => { void load(); }, [load]);
  if (!snapshot) return <div className="grid min-h-screen place-items-center bg-background p-8 text-foreground"><div className="max-w-lg space-y-4">
    <h1 className="text-3xl font-black">TinyHRIS</h1><p role={error ? 'alert' : 'status'}>{error ?? t('Memuat agensi Anda…', 'Loading your agency…')}</p>
    {!loading ? <GameButton onClick={() => void load()}>{t('Coba lagi', 'Try again')}</GameButton> : null}
  </div></div>;
  const { player, contract, company, offerings, employees, quests, attendance, payroll } = snapshot;
  const date = `${player.currentYear}-${String(player.currentMonth).padStart(2, '0')}-${String(player.currentDay).padStart(2, '0')}`;
  const avg = (field: 'trust' | 'mood') => employees.length ? Math.round(employees.reduce((sum, employee) => sum + employee[field], 0) / employees.length) : 0;
  const stats: GameStats = {
    currentDay: player.currentDay, startDate: '2026-01-01', currentDate: date, gameYear: player.currentYear - 2025,
    phase: 'morning', officeCash: player.officeCash, reputation: player.reputation, employeeTrust: avg('trust'), recruitmentCredits: 0,
  };
  const titles: Record<View, string> = {
    dashboard: t('Pusat Kendali Agensi', 'Agency Command Center'), attendance: t('Absensi Kontrak', 'Contract Attendance'),
    'time-management': t('Review & Manajemen Waktu', 'Attendance Review & Time Management'),
    'employee-activity': t('Karyawan Kontrak', 'Contract Employees'), payroll: t('Payroll Kontrak', 'Contract Payroll'),
    recruitment: t('Perusahaan & Kontrak', 'Companies & Contracts'), 'company-progress': t('Progress Perusahaan', 'Company Progress'),
  };
  const latestDay = Math.max(1, ...attendance.map((record) => record.contractDay));
  const day = selectedDay ?? latestDay;
  const selectedRecords = attendance.filter((record) => record.contractDay === day);
  const review = (id: number, status: string, notes: string) => { void act(`/api/attendance-records/${id}/review`, { reviewStatus: status, notes }); };
  const showContract = ['dashboard', 'recruitment', 'company-progress'].includes(view) && !employeeId;
  const showAttendance = ['attendance', 'time-management'].includes(view) && !employeeId;
  const employee = employeeId ? employees.find((entry) => String(entry.id) === employeeId || entry.employeeId === employeeId) : undefined;
  return <GameShell statsOverride={stats} energy={player.energy}>
    <div className="space-y-6" aria-busy={busy}>
      <section className={panel}><p className="text-xs font-bold uppercase tracking-[0.25em] text-primary">TinyHRIS · {player.agencyName}</p>
        <h1 className="mt-3 text-3xl font-black sm:text-4xl">{employeeId ? t('Detail Karyawan', 'Employee Detail') : titles[view]}</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{t('Kelola kontrak perusahaan, karyawan, absensi, dan payroll agensi Anda. Progress tersimpan otomatis.', 'Manage company contracts, employees, attendance, and agency payroll. Progress saves automatically.')}</p>
        <p className="mt-2 text-xs text-muted-foreground">{t('Save tersimpan untuk browser ini. Gunakan browser yang sama untuk melanjutkan.', 'Your save is linked to this browser. Use the same browser to continue.')}</p>
      </section>
      {error ? <div role="alert" className="rounded-2xl border border-game-risk/40 bg-game-risk/10 p-4 text-game-risk">{error}</div> : null}
      {view === 'dashboard' && !employeeId ? <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GameStatCard label="Office Cash" value={money(player.officeCash)} icon={<Banknote />} tone="cash" />
        <GameStatCard label={t('Reputasi', 'Reputation')} value={`${player.reputation}%`} icon={<ShieldCheck />} tone="trust" />
        <GameStatCard label={t('Mood tim', 'Team mood')} value={employees.length ? `${avg('mood')}%` : '—'} icon={<HeartHandshake />} tone="energy" />
        <GameStatCard label={t('Karyawan kontrak', 'Contract employees')} value={employees.length} icon={<BriefcaseBusiness />} tone="exp" />
      </section> : null}
      {showContract ? <>
        <Section title={t('Kontrak Aktif', 'Active Contract')}>
          {contract ? <div className="space-y-3"><h3 className="text-2xl font-black text-primary">{company?.companyName}</h3>
            <p className="text-sm text-muted-foreground">{contract.contractId} · {company?.industry} · Tier {company?.tier}</p>
            <div className="grid gap-3 sm:grid-cols-3"><div className={item}>{t('Durasi', 'Duration')}: <strong>{contract.durationDays} {t('hari', 'days')}</strong></div>
              <div className={item}>{t('Reward kontrak', 'Contract reward')}: <strong>{money(contract.contractCashReward)}</strong></div>
              <div className={item}>{t('Kepuasan klien', 'Client satisfaction')}: <strong>{contract.clientSatisfaction}%</strong></div></div>
            <p className="text-xs text-muted-foreground">{contract.startAt.slice(0, 10)} → {contract.endAt.slice(0, 10)}</p>
            <div className="flex flex-wrap gap-3"><Link className="font-bold text-primary hover:underline" href="/time-management">{t('Kelola absensi →', 'Manage attendance →')}</Link><Link className="font-bold text-primary hover:underline" href="/employee-activity">{t('Lihat karyawan →', 'View employees →')}</Link></div>
          </div> : <Empty>{t('Belum ada kontrak aktif. Generate penawaran dan pilih satu perusahaan di bawah.', 'No active contract. Generate offerings and choose a company below.')}</Empty>}
        </Section>
        <Section title={t('Penawaran Perusahaan', 'Company Offerings')}>
          <GameButton disabled={busy} onClick={() => void act(`/api/players/${player.id}/company-offerings/generate`)}>{busy ? t('Memproses…', 'Working…') : t('Generate penawaran', 'Generate offerings')}</GameButton>
          <div className="mt-4 grid gap-4 xl:grid-cols-3">{offerings.map((offering) => <article key={offering.id} className={item}>
            <div className="mb-3 flex gap-2"><GameBadge>Tier {offering.tier}</GameBadge>{offering.isAccepted ? <GameBadge variant="success">{t('Diambil', 'Accepted')}</GameBadge> : null}</div>
            <h3 className="text-lg font-black">{offering.companyName}</h3><p className="mt-1 text-xs text-muted-foreground">{offering.industry}</p>
            <p className="mt-3 font-bold">{offering.contractTitle}</p><p className="mt-2 text-sm leading-6 text-muted-foreground">{offering.contractDescription}</p>
            <p className="mt-3 text-sm">{offering.estimatedEmployeeCount} {t('karyawan', 'employees')} · {offering.durationDays} {t('hari', 'days')}</p>
            <p className="my-3 text-xl font-black text-game-cash">{money(offering.estimatedReward)}</p>
            <GameButton disabled={busy || !!contract || offering.isAccepted} onClick={() => void act(`/api/company-offerings/${offering.id}/take-contract`)}>{t('Ambil kontrak', 'Take contract')}</GameButton>
          </article>)}</div>
        </Section>
        {contract ? <Section title={t('Quest Kontrak', 'Contract Quests')}><div className="grid gap-4 lg:grid-cols-2">{quests.map((quest) => <article key={quest.id} className={item}>
          <div className="mb-3 flex flex-wrap gap-2"><GameBadge>{QuestCategory[quest.questCategory]}</GameBadge><GameBadge variant={quest.questStatus === QuestStatus.Completed ? 'success' : 'default'}>{QuestStatus[quest.questStatus]}</GameBadge>{quest.isRequired ? <GameBadge variant="warning">{t('Wajib', 'Required')}</GameBadge> : null}</div>
          <h3 className="font-black">{quest.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{quest.description}</p>
          <p className="mb-2 mt-4 text-sm font-bold">{quest.currentValue}/{quest.targetValue} · {money(quest.cashReward)}</p><ProgressBar value={quest.targetValue > 0 ? quest.currentValue / quest.targetValue * 100 : 0} />
        </article>)}</div></Section> : null}
      </> : null}
      {showAttendance ? <Section title={t('Absensi & Review', 'Attendance & Review')}>
        {contract ? <>
          <div className="mb-5 flex flex-wrap items-center gap-3"><label className="text-sm font-bold">{t('Hari kontrak', 'Contract day')}
            <select aria-label={t('Hari kontrak', 'Contract day')} className="ml-3 rounded-xl border border-border bg-background px-3 py-2" value={day} onChange={(event) => setSelectedDay(Number(event.target.value))}>
              {Array.from({ length: contract.durationDays }, (_, index) => <option value={index + 1} key={index + 1}>{index + 1}</option>)}
            </select></label>
            <GameButton disabled={busy || selectedRecords.length > 0} onClick={() => void act(`/api/contracts/${contract.id}/attendance/generate-day?day=${day}`)}>{t('Generate absensi', 'Generate attendance')}</GameButton>
            <GameBadge>{selectedRecords.filter((record) => record.reviewStatus !== AttendanceReviewStatus.NotReviewed).length}/{selectedRecords.length} {t('direview', 'reviewed')}</GameBadge>
          </div>
          {selectedRecords.length ? <AttendanceTable records={selectedRecords} busy={busy} review={review} t={t} /> : <Empty>{t('Belum ada absensi untuk hari ini. Tekan Generate absensi.', 'No attendance for this day. Select Generate attendance.')}</Empty>}
        </> : <Empty><Link href="/recruitment" className="font-bold text-primary">{t('Ambil kontrak perusahaan terlebih dahulu →', 'Take a company contract first →')}</Link></Empty>}
      </Section> : null}
      {view === 'employee-activity' && !employeeId ? <Section title={t('Tim Kontrak', 'Contract Team')}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{employees.map((entry) => <Link className={`${item} transition hover:border-primary/50`} key={entry.id} href={`/employee-activity/${entry.id}`}>
          <h3 className="font-black text-primary">{entry.fullName}</h3><p className="mt-1 text-sm text-muted-foreground">{EmployeeRole[entry.skill]} · {EmployeeStatus[entry.employeeStatus]}</p>
          <p className="mt-3 text-sm">Mood {entry.mood}% · Trust {entry.trust}%</p><p className="mt-2 text-sm">{t('Risiko absensi', 'Attendance risk')}: {entry.attendanceRisk}%</p>
          <div className="mt-3"><ProgressBar value={entry.attendanceRisk} variant={entry.attendanceRisk > 50 ? 'risk' : 'warning'} /></div>
        </Link>)}</div>{!employees.length ? <Empty>{t('Karyawan dibuat otomatis ketika kontrak diambil.', 'Employees are generated when a contract is accepted.')}</Empty> : null}
      </Section> : null}
      {employeeId ? employee ? <EmployeeProfile employee={employee} snapshot={snapshot} t={t} /> : <Section title={t('Karyawan tidak ditemukan', 'Employee not found')}><Link href="/employee-activity" className="text-primary">← {t('Kembali ke daftar karyawan', 'Back to employees')}</Link></Section> : null}
      {view === 'payroll' && !employeeId ? <>
        <Section title={t('Komponen Payroll', 'Payroll Components')}><div className="grid gap-3 md:grid-cols-3">{snapshot.payrollComponents.map((component) => <div key={component.id} className={item}>
          <GameBadge variant={component.payrollType === PayrollComponentType.Deduction ? 'risk' : 'success'}>{PayrollComponentType[component.payrollType]}</GameBadge>
          <h3 className="mt-3 font-black">{component.payrollName}</h3><p className="mt-2 text-xl font-black">{money(component.amount)}</p>
        </div>)}</div>{!snapshot.payrollComponents.length ? <Empty>{t('Komponen dibuat jika quest kontrak membutuhkan aturan payroll.', 'Components are generated when contract quests require payroll rules.')}</Empty> : null}</Section>
        <Section title={t('Preview Payroll Terbaru', 'Latest Payroll Preview')}>
          <p className="mb-4 text-sm text-muted-foreground">{t('Perhitungan berdasarkan hari absensi terbaru. Preview belum merupakan pembayaran gaji.', 'Calculated from the latest attendance day. A preview does not pay salaries.')}</p>
          {payroll.length ? <><p className="mb-4 text-2xl font-black text-game-cash">{t('Total net pay', 'Total net pay')}: {money(payroll.reduce((sum, row) => sum + row.netPay, 0))}</p>
            <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-border">{['Employee', 'Day', 'Base', 'Gross', 'Deduction', 'Net'].map((label) => <th className="p-3" key={label}>{label}</th>)}</tr></thead><tbody>{payroll.map((row) => <tr className="border-b border-border" key={row.contractEmployeeId}>
              <td className="p-3 font-bold"><Link href={`/employee-activity/${row.contractEmployeeId}`} className="text-primary">{row.employeeName}</Link></td><td className="p-3">{row.contractDay}</td><td className="p-3">{money(row.basePay)}</td><td className="p-3">{money(row.grossPay)}</td><td className="p-3">{money(row.totalDeduction)}</td><td className="p-3 font-black">{money(row.netPay)}</td>
            </tr>)}</tbody></table></div></> : <Empty><Link href="/time-management" className="text-primary">{t('Generate absensi untuk menghitung payroll →', 'Generate attendance to calculate payroll →')}</Link></Empty>}
        </Section>
      </> : null}
    </div>
  </GameShell>;
}
