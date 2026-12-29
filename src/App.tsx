/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X, Calendar, Megaphone } from 'lucide-react';
import { useAksaraStore } from './hooks/useAksaraStore';
import { SplashScreen } from './components/SplashScreen';
import { AuthGatePage } from './components/AuthGatePage';
import { AppShell } from './components/AppShell';
import { BerandaPage } from './components/BerandaPage';
import { EventPage } from './components/EventPage';
import { InfoKasPage } from './components/InfoKasPage';
import { QuranPage } from './components/QuranPage';
import { EktaPage } from './components/EktaPage';
import { ProfilPage } from './components/ProfilPage';
import { StrukturPage } from './components/StrukturPage';
import { PiketPage } from './components/PiketPage';
import { AdminConsoleV1 } from './components/AdminConsoleV1';
import { EventQrScannerModalV1 } from './components/EventQrScannerModalV1';
import { FloatingQuickLinks } from './components/FloatingQuickLinks';
import { ActionModals } from './components/ActionModals';
import { toImageSrc } from './utils/format';
import { getEffectiveTodayHoliday } from './utils/piket';
import type {
  AksaraAnnouncement,
  AksaraEvent,
  AksaraKasTransaction,
  InfoSubTab,
  NavTab,
  QuickModalType,
} from './types/aksara';

const USER_POPUP_SEEN_KEY = 'aksara_user_popup_seen_v1';

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigatePath = (nextPath: string, initialTab?: NavTab) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    if (initialTab) {
      try {
        sessionStorage.setItem('aksara_pending_user_tab_v1', initialTab);
      } catch {
        // ignore
      }
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isAdminRoute = pathname.replace(/\/+$/, '').toLowerCase() === '/adminlog';

  if (isAdminRoute) {
    return (
      <AdminPortalRoute
        key="aksara-admin-route-v1"
        onGoHome={() => navigatePath('/')}
        onOpenOrgChart={() => navigatePath('/', 'struktur')}
      />
    );
  }

  return <UserPortalRoute key="aksara-user-route-v1" />;
}

function renderToast(store: ReturnType<typeof useAksaraStore>) {
  if (!store.toast) return null;
  return (
    <div
      role="status"
      className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-sm z-[80] bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-aksara-in"
    >
      {store.toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
      {store.toast.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />}
      {store.toast.type === 'info' && <Info className="w-5 h-5 text-sky-400 shrink-0" />}
      <span className="text-xs sm:text-sm font-medium flex-1">{store.toast.message}</span>
      <button
        onClick={store.clearToast}
        aria-label="Tutup notifikasi"
        className="text-slate-400 hover:text-white"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

function AdminPortalRoute({
  onGoHome,
  onOpenOrgChart,
}: {
  onGoHome: () => void;
  onOpenOrgChart: () => void;
}) {
  const store = useAksaraStore('admin');
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setShowSplash(false), 650);
    return () => window.clearTimeout(t);
  }, []);

  const toastUI = renderToast(store);

  if (showSplash || store.authLoading) {
    return (
      <>
        <SplashScreen visible={true} />
        {toastUI}
      </>
    );
  }

  return (
    <>
      <AdminConsoleV1
        isAuthenticated={store.isAuthenticated}
        isFirebaseAuthVerified={store.isFirebaseAuthVerified}
        permissions={store.permissions}
        profile={store.profile}
        adminRegistrationCode={store.adminRegistrationCode}
        settings={store.settings}
        members={store.members}
        divisions={store.divisions}
        banners={store.banners}
        events={store.events}
        calendarSchedules={store.calendarSchedules}
        announcements={store.announcements}
        aspirations={store.aspirations}
        kasTransactions={store.kasTransactions}
        kasStats={{
          masuk: store.kasStats.masuk,
          keluar: store.kasStats.keluar,
          saldo: store.kasStats.balance,
        }}
        programs={store.programs}
        floatingLinks={store.floatingLinks}
        quotes={store.quotes}
        pendingQuotes={store.pendingQuotes}
        attendance={store.attendance}
        loginPopup={store.loginPopup}
        onLogin={store.loginWithDatabaseAccount}
        onResetPassword={store.resetPassword}
        onLogout={store.logout}
        onGoHome={onGoHome}
        onOpenOrgChart={onOpenOrgChart}
        onCreateEvent={store.createEvent}
        onUpdateEvent={store.updateEvent}
        onDeleteEvent={store.deleteEvent}
        onRecordAttendanceByQr={store.recordAttendanceByQr}
        onCreateSchedule={store.createCalendarSchedule}
        onUpdateSchedule={store.updateCalendarSchedule}
        onDeleteSchedule={store.deleteCalendarSchedule}
        onCreateProgram={store.createProgram}
        onUpdateProgram={store.updateProgram}
        onDeleteProgram={store.deleteProgram}
        onToggleActivity={store.toggleProgramActivity}
        onAddActivity={store.addProgramActivity}
        onRemoveActivity={store.removeProgramActivity}
        onCreateFloatingLink={store.createFloatingLink}
        onUpdateFloatingLink={store.updateFloatingLink}
        onDeleteFloatingLink={store.deleteFloatingLink}
        onCreateBanner={store.createBanner}
        onUpdateBanner={store.updateBanner}
        onDeleteBanner={store.deleteBanner}
        onSaveOrgConfig={store.saveOrgConfig}
        onCreateDivision={store.createDivision}
        onUpdateDivision={store.updateDivision}
        onDeleteDivision={store.deleteDivision}
        onUpdateMemberRoleAndPosition={store.updateMemberRoleAndPosition}
        onRegenerateRegCode={store.regenerateRegistrationCode}
        onSaveLoginPopup={store.saveLoginPopup}
        onPublishAppUpdate={store.publishAppUpdate}
        onCreateAnnouncement={store.createAnnouncement}
        onDeleteAnnouncement={store.deleteAnnouncement}
        onAddKas={store.addKasTransaction}
        onDeleteKas={store.deleteKasTransaction}
        onApproveQuote={store.approveQuote}
        onDeleteQuote={store.deleteQuote}
        onDeleteAttendance={store.deleteAttendanceRecord}
        onClearAllAttendance={store.clearAllAttendance}
        piketSchedules={store.piketSchedules}
        piketAttendance={store.piketAttendance}
        piketHolidays={store.piketHolidays}
        onCreatePiketSchedule={store.createPiketSchedule}
        onUpdatePiketSchedule={store.updatePiketSchedule}
        onDeletePiketSchedule={store.deletePiketSchedule}
        onScanPiketQr={store.recordPiketAttendanceByQr}
        onDeletePiketAttendance={store.deletePiketAttendance}
        onAddPiketHoliday={store.addPiketHoliday}
        onDeletePiketHoliday={store.deletePiketHoliday}
        currentAccountKey={store.currentAccountKey}
        onLikeAspiration={store.likeAspiration}
        onAddAspirationComment={store.addAspirationComment}
        onDeleteAspirationComment={store.deleteAspirationComment}
      />
      {toastUI}
    </>
  );
}

function UserPortalRoute() {
  const store = useAksaraStore('user');
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    try {
      const pending = sessionStorage.getItem('aksara_pending_user_tab_v1') as NavTab | null;
      if (pending) {
        sessionStorage.removeItem('aksara_pending_user_tab_v1');
        return pending;
      }
    } catch {
      // ignore
    }
    return 'beranda';
  });
  const [infoSubTab, setInfoSubTab] = useState<InfoSubTab>('informasi');
  const [selectedSurah, setSelectedSurah] = useState<number | null>(null);
  const [activeModal, setActiveModal] = useState<QuickModalType>(null);
  const [editingEvent, setEditingEvent] = useState<AksaraEvent | null>(null);
  const [editingInfo, setEditingInfo] = useState<AksaraAnnouncement | null>(null);
  const [editingKas, setEditingKas] = useState<AksaraKasTransaction | null>(null);
  const [qrScannerEvent, setQrScannerEvent] = useState<AksaraEvent | null>(null);
  const [dismissedPopupKey, setDismissedPopupKey] = useState<string>(() => {
    try {
      return sessionStorage.getItem(USER_POPUP_SEEN_KEY) || '';
    } catch {
      return '';
    }
  });

  const handleOpenModal = (modal: QuickModalType) => {
    if (modal === 'proker') {
      store.markProkersSeen();
    }
    setActiveModal(modal);
  };

  const handleCloseModal = () => {
    setActiveModal(null);
    setEditingEvent(null);
    setEditingInfo(null);
    setEditingKas(null);
  };

  useEffect(() => {
    const t = window.setTimeout(() => setShowSplash(false), 950);
    return () => window.clearTimeout(t);
  }, []);

  const handleNavigate = (tab: NavTab, subTab?: InfoSubTab) => {
    setActiveTab(tab);
    if (tab === 'event') {
      store.markEventsSeen();
    }
    if (tab === 'info') {
      const targetSub = subTab || infoSubTab;
      if (subTab) setInfoSubTab(subTab);
      if (targetSub === 'aspirasi') {
        store.markAspirationsSeen();
      } else if (targetSub === 'informasi') {
        store.markInfosSeen();
      }
    } else if (subTab) {
      setInfoSubTab(subTab);
    }
    if (tab !== 'quran') setSelectedSurah(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInfoSubTabChange = (nextSub: InfoSubTab) => {
    setInfoSubTab(nextSub);
    if (nextSub === 'informasi') store.markInfosSeen();
    if (nextSub === 'aspirasi') store.markAspirationsSeen();
  };

  const todayPiketHoliday = useMemo(
    () => getEffectiveTodayHoliday(store.piketHolidays),
    [store.piketHolidays]
  );

  const myPiketTodayCount = useMemo(() => {
    if (todayPiketHoliday || !store.profile || store.piketSchedules.length === 0) return 0;
    const now = new Date();
    const dayNames = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
    const monthNames = [
      'januari',
      'februari',
      'maret',
      'april',
      'mei',
      'juni',
      'juli',
      'agustus',
      'september',
      'oktober',
      'november',
      'desember',
    ];
    const todayName = dayNames[now.getDay()];
    const weekNum = Math.ceil(now.getDate() / 7);
    const dateNum = now.getDate();
    const monthName = monthNames[now.getMonth()];
    const uid = store.profile.uid;
    const nia = (store.profile.nia || '').trim().toUpperCase();
    return store.piketSchedules.filter((s) => {
      const assigned = s.members.some(
        (m) => m.uid === uid || (nia && nia !== '-' && m.nia.trim().toUpperCase() === nia)
      );
      if (!assigned) return false;
      if (s.frequency === 'harian') return s.slotLabel.toLowerCase().includes(todayName);
      if (s.frequency === 'mingguan') return s.slotKey === `w${weekNum}`;
      if (s.frequency === 'bulanan') return Number(s.slotKey.replace(/\D/g, '')) === dateNum;
      if (s.frequency === 'tahunan') return s.slotLabel.toLowerCase().includes(monthName);
      return false;
    }).length;
  }, [store.piketSchedules, store.profile, todayPiketHoliday]);

  const handleOpenSurah = (surahNumber: number) => {
    setSelectedSurah(surahNumber);
    setActiveTab('quran');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const popupSignature = store.loginPopup
    ? `${store.loginPopup.updatedAt || 0}:${store.loginPopup.title}`
    : '';
  const showUserLoginPopup = Boolean(
    store.isAuthenticated &&
      store.loginPopup?.enabled &&
      store.loginPopup.title.trim() !== '' &&
      dismissedPopupKey !== popupSignature
  );

  const dismissUserLoginPopup = () => {
    setDismissedPopupKey(popupSignature);
    try {
      sessionStorage.setItem(USER_POPUP_SEEN_KEY, popupSignature);
    } catch {
      // ignore
    }
  };

  const toastUI = renderToast(store);

  if (showSplash || store.authLoading) {
    return (
      <>
        <SplashScreen visible={true} />
        {toastUI}
      </>
    );
  }

  // Mandatory User Auth Gate (isolated from /adminlog Admin session)
  if (!store.isAuthenticated) {
    return (
      <>
        <AuthGatePage
          onLogin={store.loginWithDatabaseAccount}
          onRegister={store.registerEmail}
          onResetPassword={store.resetPassword}
        />
        {toastUI}
      </>
    );
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={(tab) => handleNavigate(tab)}
        onOpenModal={handleOpenModal}
        profile={store.profile}
        isSignedIn={store.isAuthenticated}
        eventBadge={store.unseenEventCount}
        infoBadge={store.unseenInfoCount + store.unseenAspirationCount}
        prokerBadge={store.unseenProkerCount}
      >
        {activeTab === 'beranda' && (
          <BerandaPage
            profile={store.profile}
            isAdmin={store.permissions.canModerateQuotes}
            isSignedIn={store.isAuthenticated}
            appConfig={store.appConfig}
            settings={store.settings}
            divisionsCount={store.divisions.length}
            unseenProkerCount={store.unseenProkerCount}
            piketSchedulesCount={store.piketSchedules.length}
            myPiketTodayCount={myPiketTodayCount}
            todayPiketHoliday={todayPiketHoliday}
            unseenEventCount={store.unseenEventCount}
            unseenInfoCount={store.unseenInfoCount}
            unseenAspirationCount={store.unseenAspirationCount}
            latestAnnouncement={store.announcements[0] || null}
            latestEvent={store.events[0] || null}
            permissionDeniedCols={store.permissionDeniedCols}
            activeEventsCount={store.activeEventsCount}
            announcementsCount={store.announcements.length}
            aspirations={store.aspirations}
            kasBalance={store.kasStats.balance}
            attendanceStats={store.attendanceStats}
            myAbsenceNotifications={store.myAbsenceNotifications}
            floatingLinks={store.floatingLinks}
            quotes={store.quotes}
            pendingQuotes={store.pendingQuotes}
            banners={store.banners}
            onNavigate={handleNavigate}
            onOpenModal={handleOpenModal}
            onOpenSurah={handleOpenSurah}
            onApproveQuote={store.approveQuote}
            onDeleteQuote={store.deleteQuote}
            currentAccountKey={store.currentAccountKey}
            onLikeAspiration={store.likeAspiration}
            onAddAspirationComment={store.addAspirationComment}
            onDeleteAspirationComment={store.deleteAspirationComment}
          />
        )}

        {activeTab === 'event' && (
          <EventPage
            events={store.events}
            attendance={store.attendance}
            profile={store.profile}
            canCreateEvent={store.permissions.canManageEvents}
            onOpenModal={(m) => {
              setEditingEvent(null);
              handleOpenModal(m);
            }}
            onEditEvent={(ev) => {
              setEditingEvent(ev);
              handleOpenModal('buat-event');
            }}
            onDeleteEvent={store.deleteEvent}
            onJoinCommittee={store.joinEventCommittee}
            onLeaveCommittee={store.leaveEventCommittee}
            onOpenQrScanner={(ev) => setQrScannerEvent(ev)}
          />
        )}

        {activeTab === 'info' && (
          <InfoKasPage
            subTab={infoSubTab}
            onChangeSubTab={handleInfoSubTabChange}
            infoBadge={store.unseenInfoCount}
            aspirationBadge={store.unseenAspirationCount}
            announcements={store.announcements}
            aspirations={store.aspirations}
            kasTransactions={store.kasTransactions}
            kasStats={store.kasStats}
            meetings={store.meetings}
            canManageInfo={store.permissions.canManageInfo}
            canManageKas={store.permissions.canManageKas}
            onOpenModal={(m) => {
              setEditingInfo(null);
              setEditingKas(null);
              handleOpenModal(m);
            }}
            onEditAnnouncement={(info) => {
              setEditingInfo(info);
              handleOpenModal('buat-info');
            }}
            onDeleteAnnouncement={store.deleteAnnouncement}
            onEditKas={(tx) => {
              setEditingKas(tx);
              handleOpenModal('tambah-kas');
            }}
            onDeleteKas={store.deleteKasTransaction}
            onLikeAspiration={store.likeAspiration}
            onAddAspirationComment={store.addAspirationComment}
            onDeleteAspirationComment={store.deleteAspirationComment}
            currentAccountKey={store.currentAccountKey}
            isSignedIn={store.isAuthenticated}
            isAdmin={store.permissions.canModerateQuotes}
          />
        )}

        {activeTab === 'quran' && (
          <QuranPage
            favoriteSurahs={store.favoriteSurahs}
            onToggleFavorite={store.toggleFavoriteSurah}
            selectedSurahNumber={selectedSurah}
            onSelectSurahNumber={setSelectedSurah}
          />
        )}

        {activeTab === 'ekta' && (
          <EktaPage
            profile={store.profile}
            onOpenModal={handleOpenModal}
            onNotify={store.notify}
          />
        )}

        {activeTab === 'profil' && (
          <ProfilPage
            profile={store.profile}
            appVersion={store.appConfig.appVersion}
            appUpdate={store.settings.appUpdate}
            orgConfig={store.settings.orgConfig}
            isSignedIn={store.isAuthenticated}
            onBack={() => handleNavigate('beranda')}
            onOpenModal={handleOpenModal}
            onLogout={store.logout}
          />
        )}

        {activeTab === 'struktur' && (
          <StrukturPage
            members={store.members}
            divisions={store.divisions}
            orgConfig={store.settings.orgConfig}
            onBack={() => handleNavigate('beranda')}
          />
        )}

        {activeTab === 'piket' && (
          <PiketPage
            programs={store.programs}
            members={store.members}
            piketSchedules={store.piketSchedules}
            piketAttendance={store.piketAttendance}
            piketHolidays={store.piketHolidays}
            todayHoliday={todayPiketHoliday}
            profile={store.profile}
            canManage={store.permissions.canManageEvents}
            onBack={() => handleNavigate('beranda')}
            onOpenMyQr={() => handleOpenModal('qr-modal')}
            onCreateSchedule={store.createPiketSchedule}
            onUpdateSchedule={store.updatePiketSchedule}
            onDeleteSchedule={store.deletePiketSchedule}
            onScanAttendanceQr={store.recordPiketAttendanceByQr}
            onDeletePiketAttendance={store.deletePiketAttendance}
            onAddHoliday={store.addPiketHoliday}
            onDeleteHoliday={store.deletePiketHoliday}
          />
        )}
      </AppShell>

      <ActionModals
        activeModal={activeModal}
        onClose={handleCloseModal}
        profile={store.profile}
        permissions={store.permissions}
        events={store.events}
        calendarSchedules={store.calendarSchedules}
        banners={store.banners}
        attendance={store.attendance}
        programs={store.programs}
        divisions={store.divisions}
        members={store.members}
        orgConfig={store.settings.orgConfig}
        editingEvent={editingEvent}
        editingInfo={editingInfo}
        editingKas={editingKas}
        onSubmitAspiration={store.submitAspiration}
        onSubmitQuote={store.submitQuote}
        onCreateEvent={store.createEvent}
        onUpdateEvent={store.updateEvent}
        onCreateSchedule={store.createCalendarSchedule}
        onUpdateSchedule={store.updateCalendarSchedule}
        onDeleteSchedule={store.deleteCalendarSchedule}
        onCreateProgram={store.createProgram}
        onUpdateProgram={store.updateProgram}
        onDeleteProgram={store.deleteProgram}
        onToggleActivity={store.toggleProgramActivity}
        onAddActivity={store.addProgramActivity}
        onRemoveActivity={store.removeProgramActivity}
        onCreateAnnouncement={store.createAnnouncement}
        onUpdateAnnouncement={store.updateAnnouncement}
        onAddKas={store.addKasTransaction}
        onUpdateKas={store.updateKasTransaction}
        onUpdateProfile={store.updateMemberProfile}
        onUploadPhoto={store.uploadProfilePhoto}
        onLogin={store.loginWithDatabaseAccount}
        onRegister={store.registerEmail}
      />

      {/* Event QR Attendance Scanner Modal (v1) */}
      {qrScannerEvent && (
        <EventQrScannerModalV1
          event={qrScannerEvent}
          members={store.members}
          attendance={store.attendance}
          onClose={() => setQrScannerEvent(null)}
          onScanSubmit={store.recordAttendanceByQr}
        />
      )}

      {/* Dynamic User Login Popup configured by Admin */}
      {showUserLoginPopup && store.loginPopup && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
          onClick={(e) => e.target === e.currentTarget && dismissUserLoginPopup()}
        >
          <div className="w-full max-w-md rounded-[28px] bg-white shadow-2xl overflow-hidden animate-aksara-in">
            {store.loginPopup.bannerImage ? (
              <div className="relative h-44 bg-gradient-to-br from-blue-600 to-cyan-500">
                <img
                  src={toImageSrc(store.loginPopup.bannerImage)}
                  alt={store.loginPopup.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                <button
                  onClick={dismissUserLoginPopup}
                  aria-label="Tutup popup"
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-900/55 hover:bg-slate-900/75 text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
                {store.loginPopup.badgeLabel && (
                  <span className="absolute bottom-3 left-4 px-3 py-1 rounded-full bg-amber-500 text-white text-[11px] font-bold">
                    {store.loginPopup.badgeLabel}
                  </span>
                )}
              </div>
            ) : (
              <div className="px-5 pt-5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
                  <Megaphone className="w-3.5 h-3.5" />
                  {store.loginPopup.badgeLabel || 'Pengumuman Penting'}
                </span>
                <button
                  onClick={dismissUserLoginPopup}
                  aria-label="Tutup popup"
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="p-5 flex flex-col gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                  {store.loginPopup.title}
                </h3>
                {store.loginPopup.highlightDate && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                    <Calendar className="w-3.5 h-3.5" />
                    {store.loginPopup.highlightDate}
                  </p>
                )}
                {store.loginPopup.description && (
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {store.loginPopup.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={dismissUserLoginPopup}
                  className="flex-1 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
                >
                  Tutup
                </button>
                {store.loginPopup.actionTarget && store.loginPopup.actionTarget !== 'none' && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = store.loginPopup?.actionTarget;
                      dismissUserLoginPopup();
                      if (target === 'event') handleNavigate('event');
                      else if (target === 'info') handleNavigate('info', 'informasi');
                      else if (target === 'proker') handleOpenModal('proker');
                    }}
                    className="flex-1 h-11 rounded-2xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold"
                  >
                    {store.loginPopup.actionLabel || 'Lihat Detail'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Quick-Link Icon (right-lower side, 5-second pause cycle) */}
      <FloatingQuickLinks links={store.floatingLinks} />

      {toastUI}
    </>
  );
}
