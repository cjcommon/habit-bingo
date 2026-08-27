import { useRef, type CSSProperties } from "react";
import type { HabitPeriod, ReminderSlotId, Settings } from "@habit-bingo/types";
import {
  BOARD_SIZES,
  DIFFICULTY_HINT,
  DIFFICULTY_IDS,
  DIFFICULTY_LABEL,
  MAX_PROFILES,
  PERIODS,
  PERIOD_LABEL,
  REMINDER_SLOTS,
  REMINDER_SLOT_LABEL,
} from "@habit-bingo/types";
import { THEME_OPTIONS } from "../constants";
import { canUseHaptic } from "../lib/feedback";
import { requestNotifyPermission } from "../lib/reminders";
import { APP_VERSION } from "../version";
import { ScreenHeader } from "../components/ScreenHeader";
import { Toggle } from "../components/Toggle";
import type { ProfileRecord } from "../lib/storage";

const WEEKLY_MONTHLY = PERIODS.filter((p) => p !== "daily");

export function SettingsScreen({
  settings,
  onChange,
  onBoardSizeChange,
  onDifficultyChange,
  onBack,
  configured,
  userEmail,
  syncStatus,
  syncError,
  onLogin,
  onLogout,
  onHistory,
  onWeekly,
  onExport,
  onImportFile,
  onManualReset,
  online,
  canInstallPwa,
  onInstallPwa,
  pwaInstalled,
  profiles,
  activeProfileId,
  onSwitchProfile,
  onCreateProfile,
  onRenameProfile,
  onDeleteProfile,
  onClearLocal,
  onWipeAll,
  onDeleteAccount,
}: {
  settings: Settings;
  onChange: (next: Settings) => void;
  onBoardSizeChange: (size: Settings["size"]) => void;
  onDifficultyChange: (id: Settings["difficulty"]) => void;
  onBack: () => void;
  configured: boolean;
  userEmail: string | null;
  syncStatus: string;
  syncError: string;
  onLogin: () => void;
  onLogout: () => void;
  onHistory: () => void;
  onWeekly: () => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onManualReset: (period: HabitPeriod) => void;
  online: boolean;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  pwaInstalled?: boolean;
  profiles: ProfileRecord[];
  activeProfileId: string;
  onSwitchProfile: (id: string) => void;
  onCreateProfile: (name: string) => void;
  onRenameProfile: (id: string, name: string) => void;
  onDeleteProfile: (id: string) => void;
  onClearLocal: () => void;
  onWipeAll: () => void;
  onDeleteAccount: () => void;
}) {
  const monthlyReset = settings.resetMode === "monthly";
  const importRef = useRef<HTMLInputElement>(null);

  async function toggleReminder(period: HabitPeriod, enabled: boolean) {
    if (enabled) {
      const ok = await requestNotifyPermission();
      if (!ok) {
        window.alert("通知の許可が必要です。ブラウザの設定から許可してください。");
        return;
      }
    }
    onChange({
      ...settings,
      reminders: {
        ...settings.reminders,
        [period]: { ...settings.reminders[period], enabled },
      },
    });
  }

  async function toggleSlot(slot: ReminderSlotId, enabled: boolean) {
    if (enabled) {
      const ok = await requestNotifyPermission();
      if (!ok) {
        window.alert("通知の許可が必要です。ブラウザの設定から許可してください。");
        return;
      }
    }
    onChange({
      ...settings,
      dailySlots: {
        ...settings.dailySlots,
        [slot]: { ...settings.dailySlots[slot], enabled },
      },
    });
  }

  const rowStyle = (withBorder: boolean): CSSProperties => ({
    background: "white",
    display: "flex",
    alignItems: "center",
    padding: "14px 20px",
    gap: 14,
    ...(withBorder ? { borderTop: "1px solid #f2f8f4" } : {}),
  });

  const otherBtnStyle = (last = false): CSSProperties => ({
    width: "100%",
    textAlign: "left",
    padding: "14px 20px",
    background: "none",
    border: "none",
    borderBottom: last ? "none" : "1px solid #f2f8f4",
    fontFamily: "inherit",
    fontSize: 14,
    fontWeight: 700,
    color: "#253028",
    cursor: "pointer",
  });

  function otherLabel(title: string, detail: string) {
    return (
      <>
        <div style={{ fontSize: 14, fontWeight: 700, color: "inherit" }}>{title}</div>
        <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1, fontWeight: 600, lineHeight: 1.4 }}>
          {detail}
        </div>
      </>
    );
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <ScreenHeader title="設定" onBack={onBack} />
      <div style={{ flex: 1, overflowY: "auto" }}>
        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          端末同期
        </div>
        <div style={{ background: "white", padding: "14px 20px 16px" }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>
            {userEmail ? userEmail : "Googleアカウントでログイン"}
          </div>
          <div style={{ fontSize: 11, color: "#7a9182", marginTop: 4, lineHeight: 1.5 }}>
            {configured
              ? "同じGoogleアカウントでログインすると、機種変後もビンゴとカレンダーが復元されます。"
              : "apps/web/.env に Firebase Web 設定を入れると同期できます。"}
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#6aaa8a", marginTop: 8 }}>
            {syncStatus}
          </div>
          {!online && (
            <div style={{ fontSize: 11, fontWeight: 700, color: "#c85834", marginTop: 6 }}>
              オフライン（端末のみ保存）
            </div>
          )}
          {syncError && (
            <div style={{ fontSize: 11, color: "#c85834", marginTop: 6 }}>{syncError}</div>
          )}
          {configured && (
            <button
              type="button"
              onClick={userEmail ? onLogout : onLogin}
              style={{
                marginTop: 12,
                width: "100%",
                padding: "12px 0",
                border: "none",
                borderRadius: 12,
                background: userEmail ? "#eef6f1" : "linear-gradient(135deg, #6aaa8a, #4e8f70)",
                color: userEmail ? "#3c7259" : "white",
                fontWeight: 800,
                fontSize: 13,
                fontFamily: "inherit",
                cursor: "pointer",
              }}
            >
              {userEmail ? "ログアウト" : "Googleでログイン"}
            </button>
          )}
        </div>

        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          プロファイル
        </div>
        <div style={{ background: "white" }}>
          {profiles.map((p, i) => {
            const active = p.id === activeProfileId;
            return (
              <div
                key={p.id}
                style={{
                  ...rowStyle(i > 0),
                  flexDirection: "column",
                  alignItems: "stretch",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => onSwitchProfile(p.id)}
                    style={{
                      flex: 1,
                      textAlign: "left",
                      background: "none",
                      border: "none",
                      padding: 0,
                      fontFamily: "inherit",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>
                      {p.name}
                      {active ? "（使用中）" : ""}
                    </div>
                    <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
                      タップで切り替え
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const name = window.prompt("プロファイル名", p.name);
                      if (name != null) onRenameProfile(p.id, name);
                    }}
                    style={{
                      border: "1px solid #c5ddd0",
                      borderRadius: 8,
                      padding: "6px 10px",
                      background: "white",
                      color: "#3c7259",
                      fontWeight: 700,
                      fontSize: 12,
                      fontFamily: "inherit",
                      cursor: "pointer",
                    }}
                  >
                    改名
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(p.id)}
                    disabled={profiles.length <= 1}
                    style={{
                      border: "1px solid #f0cfc4",
                      borderRadius: 8,
                      padding: "6px 10px",
                      background: "white",
                      color: profiles.length <= 1 ? "#c5b0a8" : "#c85834",
                      fontWeight: 700,
                      fontSize: 12,
                      fontFamily: "inherit",
                      cursor: profiles.length <= 1 ? "default" : "pointer",
                    }}
                  >
                    削除
                  </button>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => {
              if (profiles.length >= MAX_PROFILES) {
                window.alert(`プロファイルは最大${MAX_PROFILES}件までです`);
                return;
              }
              const name = window.prompt("新しいプロファイル名", "プロファイル");
              if (name != null) onCreateProfile(name);
            }}
            style={otherBtnStyle(true)}
          >
            プロファイルを追加（最大{MAX_PROFILES}）
          </button>
        </div>
        <div style={{ padding: "8px 20px 0", fontSize: 11, color: "#a8bfb4", lineHeight: 1.5 }}>
          家族や用途ごとに盤・カレンダーを分けて使えます。同期時は全プロファイルがクラウドに保存されます。
        </div>

        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          動作
        </div>
        <div style={rowStyle(false)}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>盤サイズ</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              3×3 / 4×4 / 5×5 を切り替え
            </div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {BOARD_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => onBoardSizeChange(size)}
                style={{
                  padding: "6px 10px",
                  borderRadius: 8,
                  border: settings.size === size ? "none" : "1px solid #c5ddd0",
                  background: settings.size === size ? "#6aaa8a" : "white",
                  color: settings.size === size ? "white" : "#3c7259",
                  fontWeight: 800,
                  fontSize: 12,
                  fontFamily: "inherit",
                  cursor: "pointer",
                }}
              >
                {size}×{size}
              </button>
            ))}
          </div>
        </div>
        <div style={rowStyle(true)}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>難易度</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              フリーマスの有無と目標ライン数で差をつけます
            </div>
          </div>
        </div>
        <div
          style={{
            background: "white",
            display: "flex",
            gap: 6,
            padding: "0 20px 14px",
            flexWrap: "wrap",
          }}
        >
          {DIFFICULTY_IDS.filter((d) => d !== "custom").map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onDifficultyChange(id)}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: settings.difficulty === id ? "none" : "1px solid #c5ddd0",
                background: settings.difficulty === id ? "#6aaa8a" : "white",
                color: settings.difficulty === id ? "white" : "#3c7259",
                fontWeight: 800,
                fontSize: 12,
                fontFamily: "inherit",
                cursor: "pointer",
                textAlign: "left",
                lineHeight: 1.35,
              }}
            >
              <div>{DIFFICULTY_LABEL[id]}</div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  opacity: settings.difficulty === id ? 0.9 : 0.75,
                  marginTop: 2,
                }}
              >
                {DIFFICULTY_HINT[id]}
              </div>
            </button>
          ))}
          {settings.difficulty === "custom" && (
            <span style={{ fontSize: 11, fontWeight: 700, color: "#a8bfb4", alignSelf: "center" }}>
              カスタム中
            </span>
          )}
        </div>
        <div style={rowStyle(true)}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>月初リセット</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              マンスリー盤を毎月リセット
            </div>
          </div>
          <Toggle
            on={monthlyReset}
            onToggle={() =>
              onChange({
                ...settings,
                resetMode: monthlyReset ? "manual" : "monthly",
              })
            }
          />
        </div>
        <div style={rowStyle(true)}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>フリーマス</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              中央を最初から達成扱いにする（奇数辺のみ）
            </div>
          </div>
          <Toggle
            on={settings.freeSpace}
            onToggle={() => onChange({ ...settings, freeSpace: !settings.freeSpace })}
          />
        </div>
        <div style={rowStyle(true)}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>リーチ通知</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              あと1マスでビンゴのときに知らせる
            </div>
          </div>
          <Toggle
            on={settings.reachNotify}
            onToggle={async () => {
              if (!settings.reachNotify) {
                const ok = await requestNotifyPermission();
                if (!ok) {
                  window.alert("通知の許可が必要です。");
                  return;
                }
              }
              onChange({ ...settings, reachNotify: !settings.reachNotify });
            }}
          />
        </div>
        <div style={rowStyle(true)}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>週初め</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              ウィークリー盤の区切り
            </div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {(
              [
                { value: 0 as const, label: "日曜" },
                { value: 1 as const, label: "月曜" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ ...settings, weekStart: opt.value })}
                style={{
                  padding: "6px 12px",
                  borderRadius: 8,
                  border:
                    settings.weekStart === opt.value
                      ? "none"
                      : "1px solid #c5ddd0",
                  background:
                    settings.weekStart === opt.value ? "#6aaa8a" : "white",
                  color: settings.weekStart === opt.value ? "white" : "#3c7259",
                  fontWeight: 800,
                  fontSize: 12,
                  fontFamily: "inherit",
                  cursor: "pointer",
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div style={rowStyle(true)}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>目標ライン数</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              0 = なし（デイリー）
            </div>
          </div>
          <input
            type="number"
            min={0}
            max={8}
            value={settings.targetLines}
            onChange={(e) => {
              const n = Number(e.target.value);
              const clamped = Number.isFinite(n)
                ? Math.max(0, Math.min(8, Math.round(n)))
                : 0;
              onChange({ ...settings, targetLines: clamped });
            }}
            style={{
              width: 56,
              border: "1px solid #c5ddd0",
              borderRadius: 8,
              padding: "6px 8px",
              fontFamily: "inherit",
              fontSize: 13,
              fontWeight: 700,
              color: "#3c7259",
              textAlign: "center",
            }}
          />
        </div>
        <div style={rowStyle(true)}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>効果音</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              スタンプ・ビンゴ時に鳴らす
            </div>
          </div>
          <Toggle
            on={settings.feedbackSound}
            onToggle={() =>
              onChange({ ...settings, feedbackSound: !settings.feedbackSound })
            }
          />
        </div>
        {canUseHaptic() && (
          <div style={rowStyle(true)}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>バイブ</div>
              <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
                スタンプ・ビンゴ時に振動する（Android）
              </div>
            </div>
            <Toggle
              on={settings.feedbackHaptic}
              onToggle={() =>
                onChange({ ...settings, feedbackHaptic: !settings.feedbackHaptic })
              }
            />
          </div>
        )}

        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          テーマ
        </div>
        <div style={{ background: "white", padding: "14px 20px", display: "flex", gap: 10 }}>
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ ...settings, theme: opt.id })}
              title={opt.label}
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: settings.theme === opt.id ? "3px solid #253028" : "3px solid transparent",
                background: opt.color,
                cursor: "pointer",
              }}
            />
          ))}
        </div>

        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          その他
        </div>
        <div style={{ background: "white" }}>
          <button type="button" onClick={onHistory} style={otherBtnStyle()}>
            {otherLabel("過去の盤を見る", "リセット前に保存した盤を確認・復元します")}
          </button>
          <button type="button" onClick={onWeekly} style={otherBtnStyle()}>
            {otherLabel("週次レビュー", "直近7日の達成状況をまとめて振り返ります")}
          </button>
          <button
            type="button"
            onClick={() => {
              const url = `${window.location.origin}${window.location.pathname}?view=today`;
              window.location.href = url;
            }}
            style={otherBtnStyle()}
          >
            {otherLabel(
              "今日の盤（ホーム画面用）",
              "今日のデイリー盤だけを表示します。ホーム追加のショートカット向けです",
            )}
          </button>
          {canInstallPwa && onInstallPwa && (
            <button type="button" onClick={onInstallPwa} style={otherBtnStyle()}>
              {otherLabel("ホーム画面に追加（PWA）", "ブラウザからアプリのように起動できるようにします")}
            </button>
          )}
          {pwaInstalled && (
            <div style={{ padding: "10px 20px", fontSize: 12, color: "#6aaa8a", fontWeight: 700 }}>
              ホーム画面アプリとしてインストール済み
            </div>
          )}
          <button type="button" onClick={onExport} style={otherBtnStyle()}>
            {otherLabel("データを書き出す", "ビンゴ・設定などをJSONファイルに保存します")}
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            style={otherBtnStyle()}
          >
            {otherLabel("データを読み込む", "書き出したJSONから盤と設定を復元します")}
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            style={{ display: "none" }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportFile(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => onManualReset("daily")}
            style={otherBtnStyle()}
          >
            {otherLabel("デイリー盤を手動リセット", "今日のスタンプを消し、現在の盤を履歴に残します")}
          </button>
          <button
            type="button"
            onClick={() => onManualReset("weekly")}
            style={otherBtnStyle()}
          >
            {otherLabel(
              "ウィークリー盤を手動リセット",
              "今週のスタンプを消し、現在の盤を履歴に残します",
            )}
          </button>
          <button
            type="button"
            onClick={() => onManualReset("monthly")}
            style={otherBtnStyle(true)}
          >
            {otherLabel(
              "マンスリー盤を手動リセット",
              "今月のスタンプを消し、現在の盤を履歴に残します",
            )}
          </button>
        </div>
        <div style={{ padding: "8px 20px 0", fontSize: 11, color: "#a8bfb4", lineHeight: 1.5 }}>
          今日の盤はホーム画面に追加してウィジェット代わりに使えます。OS標準ウィジェットはアプリ化後に対応予定です。
        </div>

        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          リマインダー
        </div>
        <div style={{ background: "white" }}>
          {WEEKLY_MONTHLY.map((period) => {
            const pref = settings.reminders[period];
            return (
              <div
                key={period}
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "14px 20px",
                  gap: 12,
                  borderBottom: "1px solid #f2f8f4",
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>
                    {PERIOD_LABEL[period]}
                  </div>
                  <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
                    {period === "weekly" && "毎週日曜"}
                    {period === "monthly" && "毎月末日"}
                  </div>
                </div>
                {pref.enabled && (
                  <input
                    type="time"
                    value={pref.time}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        reminders: {
                          ...settings.reminders,
                          [period]: { ...pref, time: e.target.value || pref.time },
                        },
                      })
                    }
                    style={{
                      border: "1px solid #c5ddd0",
                      borderRadius: 8,
                      padding: "6px 8px",
                      fontFamily: "inherit",
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#3c7259",
                    }}
                  />
                )}
                <Toggle on={pref.enabled} onToggle={() => toggleReminder(period, !pref.enabled)} />
              </div>
            );
          })}
        </div>
        <div style={{ padding: "14px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          時間帯リマインダー（デイリー）
        </div>
        <div style={{ padding: "0 20px 8px", fontSize: 11, color: "#a8bfb4", lineHeight: 1.5 }}>
          デイリーの単一リマインダーの代わりに、朝・昼・夜の時間帯で通知します。
        </div>
        <div style={{ background: "white" }}>
          {REMINDER_SLOTS.map((slot, i) => {
            const pref = settings.dailySlots[slot];
            return (
              <div
                key={slot}
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "14px 20px",
                  gap: 12,
                  borderBottom: i < REMINDER_SLOTS.length - 1 ? "1px solid #f2f8f4" : "none",
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>
                    {REMINDER_SLOT_LABEL[slot]}
                  </div>
                </div>
                {pref.enabled && (
                  <input
                    type="time"
                    value={pref.time}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        dailySlots: {
                          ...settings.dailySlots,
                          [slot]: { ...pref, time: e.target.value || pref.time },
                        },
                      })
                    }
                    style={{
                      border: "1px solid #c5ddd0",
                      borderRadius: 8,
                      padding: "6px 8px",
                      fontFamily: "inherit",
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#3c7259",
                    }}
                  />
                )}
                <Toggle on={pref.enabled} onToggle={() => toggleSlot(slot, !pref.enabled)} />
              </div>
            );
          })}
        </div>
        <div style={{ padding: "10px 20px 4px", fontSize: 11, color: "#a8bfb4", lineHeight: 1.5 }}>
          アプリを開いているとき、または次回起動時に通知します。端末のバックグラウンド通知はネイティブ化後に対応予定です。
        </div>

        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#c85834" }}>
          データ削除
        </div>
        <div style={{ background: "white" }}>
          <button type="button" onClick={onClearLocal} style={{ ...otherBtnStyle(), color: "#c85834" }}>
            端末データを全消去
          </button>
          <button type="button" onClick={onWipeAll} style={{ ...otherBtnStyle(), color: "#c85834" }}>
            端末＋クラウドを全消去
          </button>
          <button
            type="button"
            onClick={onDeleteAccount}
            disabled={!userEmail}
            style={{
              ...otherBtnStyle(true),
              color: userEmail ? "#c85834" : "#c5b0a8",
              cursor: userEmail ? "pointer" : "default",
            }}
          >
            アカウント削除（クラウド＋連携解除）
          </button>
        </div>
        <div style={{ padding: "8px 20px 0", fontSize: 11, color: "#a8bfb4", lineHeight: 1.5 }}>
          アカウント削除はログイン中のみ実行できます。Auth の完全削除には再ログインが必要な場合があります。
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "16px 20px",
            fontSize: 13,
            color: "#a8bfb4",
            fontWeight: 600,
          }}
        >
          <span>バージョン</span>
          <span>{APP_VERSION}</span>
        </div>
      </div>
    </div>
  );
}
