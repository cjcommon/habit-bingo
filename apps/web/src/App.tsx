import { useHabitBingo } from "./lib/useHabitBingo";
import { styles } from "./theme";
import { DayDetailSheet } from "./screens/DayDetailSheet";
import { EditCellsScreen } from "./screens/EditCellsScreen";
import { HistoryScreen } from "./screens/HistoryScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { StatsScreen } from "./screens/StatsScreen";
import { TodayWidget } from "./screens/TodayWidget";

export default function App() {
  const app = useHabitBingo();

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

  return (
    <div style={styles.phoneShell}>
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
        />
      )}
      {app.screen === "settings" && (
        <SettingsScreen
          settings={app.settings}
          onChange={app.setSettings}
          onBoardSizeChange={app.setBoardSize}
          onBack={() => app.setScreen("home")}
          configured={app.sync.configured}
          userEmail={app.sync.user?.email ?? null}
          syncStatus={app.statusLabel}
          syncError={app.sync.error}
          onLogin={() => void app.sync.login()}
          onLogout={() => void app.sync.logout()}
          onHistory={() => app.setScreen("history")}
          online={app.online}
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
          onBack={() => app.setScreen("home")}
        />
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
