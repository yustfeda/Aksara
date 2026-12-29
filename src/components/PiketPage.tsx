import React from 'react';
import { ArrowLeft, CalendarClock, CalendarOff } from 'lucide-react';
import { PiketProkerView } from './PiketProkerView';
import type {
  AksaraPiketAttendance,
  AksaraPiketHoliday,
  AksaraPiketSchedule,
  AksaraProgram,
  MemberProfile,
  PiketFrequency,
} from '../types/aksara';

interface PiketPageProps {
  programs: AksaraProgram[];
  members: MemberProfile[];
  piketSchedules: AksaraPiketSchedule[];
  piketAttendance: AksaraPiketAttendance[];
  piketHolidays: AksaraPiketHoliday[];
  todayHoliday: AksaraPiketHoliday | null;
  profile: MemberProfile | null;
  canManage: boolean;
  onBack: () => void;
  onOpenMyQr: () => void;
  onCreateSchedule: (payload: {
    programId: string;
    programTitle: string;
    sekbid: string;
    frequency: PiketFrequency;
    slotKey: string;
    slotLabel: string;
    memberUids: string[];
    notes?: string;
  }) => Promise<void>;
  onUpdateSchedule: (
    id: string,
    payload: {
      programId: string;
      programTitle: string;
      sekbid: string;
      frequency: PiketFrequency;
      slotKey: string;
      slotLabel: string;
      memberUids: string[];
      notes?: string;
    }
  ) => Promise<void>;
  onDeleteSchedule: (id: string) => Promise<void>;
  onScanAttendanceQr: (params: {
    scheduleId: string;
    qrRaw: string;
  }) => Promise<{ ok: boolean; message: string; memberName?: string }>;
  onDeletePiketAttendance: (id: string) => Promise<void>;
  onAddHoliday: (payload: { date: string; label: string }) => Promise<void>;
  onDeleteHoliday: (id: string) => Promise<void>;
}

/**
 * Fullscreen Piket Program Kerja page (replaces the previous floating popup modal).
 */
export const PiketPage: React.FC<PiketPageProps> = ({
  programs,
  members,
  piketSchedules,
  piketAttendance,
  piketHolidays,
  todayHoliday,
  profile,
  canManage,
  onBack,
  onOpenMyQr,
  onCreateSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  onScanAttendanceQr,
  onDeletePiketAttendance,
  onAddHoliday,
  onDeleteHoliday,
}) => {
  return (
    <div className="flex flex-col min-h-[calc(100vh-80px)] animate-aksara-in">
      <header
        className={`text-white px-4 py-4 md:px-6 lg:px-8 flex items-center justify-between gap-3 shadow-sm ${
          todayHoliday
            ? 'bg-gradient-to-r from-[#dc2626] via-[#b91c1c] to-[#991b1b]'
            : 'bg-gradient-to-r from-[#057a55] via-[#0f766e] to-[#1d4ed8]'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke Beranda"
            className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors shrink-0"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-[22px] font-bold leading-tight truncate flex items-center gap-2">
              {todayHoliday ? (
                <CalendarOff className="w-5 h-5 shrink-0" />
              ) : (
                <CalendarClock className="w-5 h-5 shrink-0" />
              )}
              <span>Piket Program Kerja</span>
            </h1>
            <p className="text-xs sm:text-[13px] text-white/90 truncate mt-0.5">
              {todayHoliday
                ? `Libur: ${todayHoliday.label} • Tidak ada piket hari ini!`
                : 'Jadwal harian, mingguan, bulanan & tahunan • Absensi wajib scan QR'}
            </p>
          </div>
        </div>
      </header>

      <div className="px-4 py-5 md:px-6 lg:px-8 max-w-5xl w-full mx-auto flex-1">
        <PiketProkerView
          programs={programs}
          members={members}
          piketSchedules={piketSchedules}
          piketAttendance={piketAttendance}
          piketHolidays={piketHolidays}
          profile={profile}
          canManage={canManage}
          onCreateSchedule={onCreateSchedule}
          onUpdateSchedule={onUpdateSchedule}
          onDeleteSchedule={onDeleteSchedule}
          onScanAttendanceQr={onScanAttendanceQr}
          onDeletePiketAttendance={onDeletePiketAttendance}
          onAddHoliday={onAddHoliday}
          onDeleteHoliday={onDeleteHoliday}
          onOpenMyQr={onOpenMyQr}
        />
      </div>
    </div>
  );
};
