import { PERIOD_LABEL, cellCount } from "@habit-bingo/types";
import { useHabitBingo } from "./lib/useHabitBingo";
import { usePwaInstall } from "./lib/pwaInstall";
import { useViewportSafeArea } from "./lib/useViewportSafeArea";
import { shareBoardImage } from "./lib/shareBoard";
import { visibleStamps } from "./lib/bingo";
import { styles } from "./theme";
import { SyncConflictModal } from "./components/SyncConflictModal";
import { DayDetailSheet } from "./screens/DayDetailSheet";
import { EditCellsScreen } from "./screens/EditCellsScreen";
import { HistoryScreen } from "./screens/HistoryScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { OnboardingScreen } from "./screens/OnboardingScreen";
import { PrivacyScreen, SupportScreen, TermsScreen } from "./screens/LegalScreens";
import { SettingsScreen } from "./screens/SettingsScreen";
import { StatsScreen } from "./screens/StatsScreen";
import { TodayWidget } from "./screens/TodayWidget";
import { WeeklyReviewScreen } from "./screens/WeeklyReviewScreen";

export default function App() {
  useViewportSafeArea();
  const app = useHabitBingo();
  const pwa = usePwaInstall();

  async function shareCurrentBoard(opts?: { highlightLine?: number[]; title?: string }) {
    try {
      const result = await shareBoardImage({
        title: opts?.title ?? `${PERIOD_LABEL[app.period]}の盤`,
        subtitle: `習慣ビンゴ · ${app.settings.size}×${app.settings.size}`,
        habits: app.habitsByPeriod[app.period],
        stamps: visibleStamps(
          app.stampsByPeriod[app.period],
          app.settings.freeSpace,
          app.period,
          app.settings.weekStart,
          app.settings.size,
        ),
        boardSize: app.settings.size,
        freeSpace: app.settings.freeSpace,
        highlightLine: opts?.highlightLine,
      });
      if (result === "downloaded") {
        window.alert("画像をダウンロードしました");
      }
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "共有に失敗しました");
    }
  }

  if (app.isTodayView) {
    return (
      <TodayWidget
        habits={app.habitsByPeriod.daily}
        stamps={app.stampsByPeriod.daily}
        freeSpace={app.settings.freeSpace}
        boardSize={app.settings.size}
        onToggle={app.toggleDailyCell}
        onOpenApp={() => {
          window.location.href = window.location.pathname || "/";
        }}
      />
    );
  }

  if (!app.settings.onboardingDone) {
    return (
      <div style={styles.phoneShell}>
        <OnboardingScreen
          syncConfigured={app.sync.configured}
          onComplete={app.completeOnboarding}
        />
      </div>
    );
  }

  return (
    <div style={styles.phoneShell}>
      {app.sync.conflict && (
        <SyncConflictModal
          onChooseCloud={() => void app.sync.resolveConflict("cloud")}
          onChooseLocal={() => void app.sync.resolveConflict("local")}
        />
      )}

      {app.screen === "home" && (
        <HomeScreen
          habitsByPeriod={app.habitsByPeriod}
          setHabitsByPeriod={app.setHabitsByPeriod}
          stampsByPeriod={app.stampsByPeriod}
          setStampsByPeriod={app.setStampsByPeriod}
          dailyLog={app.dailyLog}
          setDailyLog={app.setDailyLog}
          period={app.period}
          setPeriod={app.setPeriod}
          onGear={() => app.setScreen("settings")}
          onEdit={() => app.setScreen("edit")}
          onHistory={() => app.setScreen("history")}
          onStats={() => app.setScreen("stats")}
          onWeekly={() => app.setScreen("weekly")}
          onDaySelect={(d) => app.setSelectedDay(d)}
          selectedDay={app.selectedDay}
          celeb={app.celeb}
          setCeleb={app.setCeleb}
          streak={app.streak}
          summary={app.summary}
          reminderBanner={app.reminderBanner}
          resetPeriod={app.resetPeriod}
          onDismissReset={() => app.setResetPeriod(null)}
          freeSpace={app.settings.freeSpace}
          boardSize={app.settings.size}
          reachNotify={app.settings.reachNotify}
          weekStart={app.settings.weekStart}
          restDays={app.settings.restDays}
          pushUndo={app.pushUndo}
          onUndo={app.undo}
          canUndo={app.canUndo}
          onManualReset={() => app.manualReset(app.period)}
          online={app.online}
          dailyLines={app.dailyLines}
          dailyDone={app.dailyDone}
          weekDone={app.weekDone}
          monthLines={app.monthLines}
          targetLines={app.settings.targetLines}
          targetMet={app.targetMet}
          isRestToday={app.isRestToday}
          onToggleRestToday={() => {
            const today = new Date();
            const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
            app.toggleRestDay(key);
          }}
          onFeedbackStamp={app.feedbackStamp}
          onFeedbackReach={app.feedbackReach}
          onFeedbackBingo={app.feedbackBingo}
          todaySkips={app.todaySkips}
          onToggleSkip={app.toggleSkipToday}
          achievements={app.achievements}
          newAchievement={app.newAchievement}
          onDismissAchievement={app.dismissAchievement}
          onBingoLines={app.recordBingoLines}
          dailyEffectiveDone={app.dailyEffectiveDone}
          totalCells={cellCount(app.settings.size)}
          onShareBoard={() => void shareCurrentBoard()}
          onShareBingo={() =>
            void shareCurrentBoard({
              title: "ビンゴ！",
              highlightLine: app.celeb?.line,
            })
          }
        />
      )}
      {app.screen === "settings" && (
        <SettingsScreen
          settings={app.settings}
          onChange={app.setSettings}
          onBoardSizeChange={app.setBoardSize}
          onDifficultyChange={app.setDifficulty}
          onBack={() => app.setScreen("home")}
          configured={app.sync.configured}
          userEmail={app.sync.user?.email ?? null}
          syncStatus={app.statusLabel}
          syncError={app.sync.error}
          onLogin={() => void app.sync.login()}
          onLogout={() => void app.sync.logout()}
          onHistory={() => app.setScreen("history")}
          onWeekly={() => app.setScreen("weekly")}
          onPrivacy={() => app.setScreen("privacy")}
          onTerms={() => app.setScreen("terms")}
          onSupport={() => app.setScreen("support")}
          online={app.online}
          canInstallPwa={pwa.canInstall}
          pwaInstalled={pwa.installed}
          onInstallPwa={() => {
            void pwa.promptInstall().then((ok) => {
              if (!ok) {
                window.alert(
                  "ブラウザのメニューから「ホーム画面に追加」を選んでください。",
                );
              }
            });
          }}
          onExport={app.exportData}
          onImportFile={(file) => void app.importFromFile(file)}
          onManualReset={app.manualReset}
          profiles={app.profiles}
          activeProfileId={app.activeProfileId}
          onSwitchProfile={app.switchProfile}
          onCreateProfile={app.createProfile}
          onRenameProfile={app.renameProfile}
          onDeleteProfile={app.deleteProfile}
          onClearLocal={app.clearAllLocalData}
          onWipeAll={() => void app.wipeAllData()}
          onDeleteAccount={() => void app.deleteAccount()}
        />
      )}
      {app.screen === "edit" && (
        <EditCellsScreen
          period={app.period}
          habits={app.habitsByPeriod[app.period]}
          freeSpace={app.settings.freeSpace}
          boardSize={app.settings.size}
          userTemplates={app.userTemplates}
          onSaveTemplate={app.saveTemplate}
          onDeleteTemplate={app.deleteTemplate}
          onSave={(h) => {
            app.setHabitsByPeriod((prev) => ({ ...prev, [app.period]: h }));
            app.setScreen("home");
          }}
          onCancel={() => app.setScreen("home")}
        />
      )}
      {app.screen === "history" && (
        <HistoryScreen
          history={app.boardHistory}
          freeSpace={app.settings.freeSpace}
          onBack={() => app.setScreen("home")}
          onRestore={app.restoreArchive}
        />
      )}
      {app.screen === "stats" && (
        <StatsScreen
          dayStats={app.dayStats}
          dailyLog={app.dailyLog}
          habits={app.habitsByPeriod.daily}
          restDays={app.settings.restDays}
          streak={app.streak}
          boardSize={app.settings.size}
          achievements={app.achievements}
          lifetimeBingoLines={app.lifetimeBingoLines}
          onBack={() => app.setScreen("home")}
        />
      )}
      {app.screen === "weekly" && (
        <WeeklyReviewScreen
          weekStats={app.weekStats}
          habits={app.habitsByPeriod.daily}
          streak={app.streak}
          onBack={() => app.setScreen("home")}
          onShare={() =>
            void shareCurrentBoard({
              title: "週次レビュー",
              highlightLine: undefined,
            })
          }
        />
      )}
      {app.screen === "privacy" && (
        <PrivacyScreen onBack={() => app.setScreen("settings")} />
      )}
      {app.screen === "terms" && (
        <TermsScreen onBack={() => app.setScreen("settings")} />
      )}
      {app.screen === "support" && (
        <SupportScreen onBack={() => app.setScreen("settings")} />
      )}
      {app.selectedDay && app.screen === "home" && (
        <DayDetailSheet
          dayKey={app.selectedDay}
          habits={app.habitsByPeriod.daily}
          indices={app.dailyLog[app.selectedDay] ?? []}
          restDays={app.settings.restDays}
          dailyLog={app.dailyLog}
          onToggleRest={() => app.toggleRestDay(app.selectedDay!)}
          onRemove={(idx) => app.removeDayStamp(app.selectedDay!, idx)}
          onClose={() => app.setSelectedDay(null)}
        />
      )}
    </div>
  );
}
