import { useEffect, useRef, useState } from "react";
import type { BoardSize, HabitCategoryId, HabitPeriod } from "@habit-bingo/types";
import {
  BOARD_SIZE,
  freeIndexFor,
  HABIT_CATEGORIES,
  HABIT_CATEGORY_COLOR,
  HABIT_CATEGORY_LABEL,
  PERIOD_LABEL,
} from "@habit-bingo/types";
import { HABIT_COLORS, HABIT_LABEL_MAX, HABIT_NOTE_MAX, TEMPLATE_NAME_MAX, TEMPLATES } from "../constants";
import { cellsFromPool, cloneCellsAsTemplate, padCells, reorderCells, type HabitCell, type UserTemplate } from "../lib/storage";
import { copyText, decodeTemplateShare, encodeTemplateShare } from "../lib/templateShare";
import { ScreenHeader } from "../components/ScreenHeader";

export function EditCellsScreen({
  period,
  habits,
  onSave,
  onCancel,
  freeSpace,
  boardSize = BOARD_SIZE,
  userTemplates,
  onSaveTemplate,
  onDeleteTemplate,
  onRewardedShuffle,
}: {
  period: HabitPeriod;
  habits: HabitCell[];
  onSave: (h: HabitCell[]) => void;
  onCancel: () => void;
  freeSpace: boolean;
  boardSize?: BoardSize;
  userTemplates: UserTemplate[];
  onSaveTemplate: (name: string, cells: HabitCell[]) => void;
  onDeleteTemplate: (id: string) => void;
  onRewardedShuffle?: () => Promise<boolean>;
}) {
  const freeIdx = freeIndexFor(boardSize);
  const [draft, setDraft] = useState<HabitCell[]>(habits.map((h) => ({ ...h })));
  const [showTpl, setShowTpl] = useState(false);
  const [naming, setNaming] = useState(false);
  const [tplName, setTplName] = useState("");
  const [rewardingShuffle, setRewardingShuffle] = useState(false);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dragFromRef = useRef<number | null>(null);
  const dragOverRef = useRef<number | null>(null);

  function patch(i: number, next: Partial<HabitCell>) {
    setDraft((prev) => {
      const copy = [...prev];
      copy[i] = { ...copy[i], ...next };
      return copy;
    });
  }

  function applyCells(cells: HabitCell[]) {
    setDraft(cloneCellsAsTemplate(cells, boardSize));
    setShowTpl(false);
    setNaming(false);
  }

  function shuffledDraft(): HabitCell[] {
    const movable = draft
      .map((_, i) => i)
      .filter((i) => !isFreeCell(i));
    const shuffled = movable.map((i) => draft[i]);
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const next = [...draft];
    movable.forEach((index, i) => {
      next[index] = shuffled[i];
    });
    return next;
  }

  async function rewardShuffle() {
    if (!onRewardedShuffle || rewardingShuffle) return;
    setRewardingShuffle(true);
    try {
      const rewarded = await onRewardedShuffle();
      if (rewarded) {
        onSave(shuffledDraft());
      } else {
        window.alert("広告を最後まで視聴できなかったため、シャッフルしていません。");
      }
    } finally {
      setRewardingShuffle(false);
    }
  }

  function isFreeCell(i: number) {
    return freeSpace && freeIdx != null && i === freeIdx;
  }

  function commitNewTemplate() {
    const name = tplName.trim();
    if (!name) {
      window.alert("テンプレート名を入力してください。");
      return;
    }
    onSaveTemplate(name, draft);
    setTplName("");
    setNaming(false);
  }

  function indexFromPoint(clientY: number): number | null {
    const rows = rowRefs.current;
    for (let i = 0; i < rows.length; i++) {
      const el = rows[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (clientY >= rect.top && clientY <= rect.bottom) return i;
    }
    return null;
  }

  function endDrag(commit: boolean) {
    const from = dragFromRef.current;
    const to = dragOverRef.current;
    dragFromRef.current = null;
    dragOverRef.current = null;
    setDragFrom(null);
    setDragOver(null);
    if (!commit || from == null || to == null || from === to) return;
    setDraft((prev) => reorderCells(prev, from, to));
  }

  useEffect(() => {
    function onMove(e: PointerEvent) {
      if (dragFromRef.current == null) return;
      const next = indexFromPoint(e.clientY);
      if (next == null || next === dragOverRef.current) return;
      dragOverRef.current = next;
      setDragOver(next);
    }
    function onUp() {
      if (dragFromRef.current == null) return;
      endDrag(true);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <ScreenHeader
        title={`${PERIOD_LABEL[period]}を編集`}
        onBack={onCancel}
      />

      <div style={{ flex: 1, overflowY: "auto", background: "white" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "12px 16px 0" }}>
          <button
            type="button"
            onClick={() => onSave(draft)}
            style={{
              flex: "1 1 140px",
              minHeight: 42,
              padding: "9px 10px",
              border: "none",
              borderRadius: 10,
              background: "linear-gradient(135deg, #6aaa8a, #4e8f70)",
              color: "white",
              fontWeight: 800,
              fontSize: 12,
              lineHeight: 1.3,
              fontFamily: "inherit",
              cursor: "pointer",
            }}
          >
            そのまま保存
          </button>
          <button
            type="button"
            onClick={() => onSave(shuffledDraft())}
            style={{
              flex: "1 1 140px",
              minHeight: 42,
              padding: "9px 10px",
              border: "1px solid #6aaa8a",
              borderRadius: 10,
              background: "#f7fbf8",
              color: "#3c7259",
              fontWeight: 800,
              fontSize: 12,
              lineHeight: 1.3,
              fontFamily: "inherit",
              cursor: "pointer",
            }}
          >
            盤をシャッフルして保存
          </button>
          {onRewardedShuffle && (
            <button
              type="button"
              onClick={() => void rewardShuffle()}
              disabled={rewardingShuffle}
              style={{
                flex: "1 1 140px",
                minHeight: 42,
                padding: "9px 10px",
                border: "1px solid #e4d0a8",
                borderRadius: 10,
                background: rewardingShuffle ? "#fbf6ee" : "white",
                color: "#a67a32",
                fontWeight: 800,
                fontSize: 12,
                lineHeight: 1.3,
                fontFamily: "inherit",
                cursor: rewardingShuffle ? "default" : "pointer",
              }}
            >
              {rewardingShuffle ? "広告を準備中…" : "広告を見て追加シャッフル"}
            </button>
          )}
        </div>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid #eef5f1" }}>
          <button
            type="button"
            onClick={() => setShowTpl((v) => !v)}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: 12,
              border: "1.5px solid #c5ddd0",
              background: "#f7fbf8",
              fontFamily: "inherit",
              fontWeight: 700,
              fontSize: 13,
              color: "#4e8f70",
              cursor: "pointer",
            }}
          >
            テンプレートを使う
          </button>
          {showTpl && (
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>プリセット</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {Object.keys(TEMPLATES).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() =>
                      applyCells(cellsFromPool(TEMPLATES[name][period], boardSize))
                    }
                    style={{
                      flex: "1 1 30%",
                      minWidth: 72,
                      padding: "10px 0",
                      borderRadius: 10,
                      border: "none",
                      background: "#e8f5ed",
                      color: "#3c7259",
                      fontWeight: 800,
                      fontSize: 12,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#a8bfb4", marginTop: 4 }}>
                マイテンプレート
              </div>
              {userTemplates.length === 0 ? (
                <div style={{ fontSize: 12, color: "#a8bfb4", fontWeight: 600 }}>
                  まだありません。下のマスを編集して保存できます。
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {userTemplates.map((tpl) => (
                    <div key={tpl.id} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => applyCells(padCells(tpl.cells, boardSize))}
                        style={{
                          flex: 1,
                          minWidth: 120,
                          textAlign: "left",
                          padding: "10px 12px",
                          borderRadius: 10,
                          border: "1.5px solid #c5ddd0",
                          background: "#f7fbf8",
                          color: "#3c7259",
                          fontWeight: 800,
                          fontSize: 13,
                          cursor: "pointer",
                          fontFamily: "inherit",
                        }}
                      >
                        {tpl.name}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const code = encodeTemplateShare(tpl.name, tpl.cells, boardSize);
                            await copyText(code);
                            window.alert("共有コードをコピーしました");
                          } catch (err) {
                            window.alert(err instanceof Error ? err.message : "コピーに失敗しました");
                          }
                        }}
                        style={{
                          padding: "10px 10px",
                          borderRadius: 10,
                          border: "1.5px solid #c5ddd0",
                          background: "white",
                          color: "#3c7259",
                          fontWeight: 800,
                          fontSize: 12,
                          cursor: "pointer",
                          fontFamily: "inherit",
                        }}
                      >
                        共有
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`「${tpl.name}」を削除しますか？`)) {
                            onDeleteTemplate(tpl.id);
                          }
                        }}
                        aria-label={`${tpl.name}を削除`}
                        style={{
                          width: 40,
                          borderRadius: 10,
                          border: "1.5px solid #f0cfc4",
                          background: "#fdf4f0",
                          color: "#c85834",
                          fontWeight: 800,
                          fontSize: 16,
                          cursor: "pointer",
                          fontFamily: "inherit",
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  const code = window.prompt("共有コードを貼り付けてください");
                  if (!code) return;
                  try {
                    const decoded = decodeTemplateShare(code);
                    applyCells(padCells(decoded.cells, boardSize));
                    window.alert(`「${decoded.name}」を読み込みました`);
                  } catch (err) {
                    window.alert(err instanceof Error ? err.message : "読み込みに失敗しました");
                  }
                }}
                style={{
                  width: "100%",
                  padding: "10px 0",
                  borderRadius: 10,
                  border: "1.5px dashed #8ec4a8",
                  background: "white",
                  color: "#4e8f70",
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                共有コードから読み込む
              </button>
              {naming ? (
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <input
                    value={tplName}
                    maxLength={TEMPLATE_NAME_MAX}
                    autoFocus
                    placeholder="名前（例: 朝ルーティン）"
                    onChange={(e) => setTplName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitNewTemplate();
                      if (e.key === "Escape") {
                        setNaming(false);
                        setTplName("");
                      }
                    }}
                    style={{
                      flex: 1,
                      border: "1.5px solid #c5ddd0",
                      borderRadius: 10,
                      padding: "10px 12px",
                      fontSize: 13,
                      fontFamily: "inherit",
                      fontWeight: 700,
                      color: "#253028",
                    }}
                  />
                  <button
                    type="button"
                    onClick={commitNewTemplate}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "none",
                      background: "#4e8f70",
                      color: "white",
                      fontWeight: 800,
                      fontSize: 12,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    保存
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNaming(false);
                      setTplName("");
                    }}
                    style={{
                      padding: "10px 10px",
                      borderRadius: 10,
                      border: "none",
                      background: "#eef6f1",
                      color: "#7a9182",
                      fontWeight: 800,
                      fontSize: 12,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    やめる
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setNaming(true)}
                  style={{
                    width: "100%",
                    padding: "10px 0",
                    borderRadius: 10,
                    border: "1.5px dashed #8ec4a8",
                    background: "white",
                    color: "#4e8f70",
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  この盤を新しいテンプレートにする
                </button>
              )}
            </div>
          )}
        </div>

        {draft.map((cell, i) => {
          const dragging = dragFrom === i;
          const dropTarget = dragOver === i && dragFrom != null && dragFrom !== i;
          return (
          <div
            key={i}
            ref={(el) => {
              rowRefs.current[i] = el;
            }}
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "10px 16px",
              gap: 6,
              borderBottom: "1px solid #f2f8f4",
              background: dragging
                ? "#e8f5ed"
                : dropTarget
                  ? "#f0f9f4"
                  : isFreeCell(i)
                    ? "#f4faf6"
                    : cell.frozen
                      ? "#f3f5f4"
                      : "white",
              boxShadow: dropTarget ? "inset 0 2px 0 #6aaa8a" : undefined,
              opacity: dragging ? 0.72 : 1,
              transition: "background 0.12s ease, opacity 0.12s ease",
              touchAction: "pan-y",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                aria-label={`${i + 1}番目をドラッグして並び替え`}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.preventDefault();
                  (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                  dragFromRef.current = i;
                  dragOverRef.current = i;
                  setDragFrom(i);
                  setDragOver(i);
                }}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  border: "1px solid #e4efe8",
                  background: dragging ? "#d7ebe0" : "#f7fbf8",
                  color: "#4e8f70",
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: "grab",
                  fontFamily: "inherit",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  touchAction: "none",
                  userSelect: "none",
                }}
              >
                ⋮⋮
              </button>
              <span style={{ fontSize: 10, fontWeight: 800, color: "#c5ddd0", width: 14 }}>{i + 1}</span>
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  background: cell.category
                    ? HABIT_CATEGORY_COLOR[cell.category]
                    : HABIT_COLORS[i % HABIT_COLORS.length],
                }}
              />
              <input
                value={isFreeCell(i) ? "FREE" : cell.label}
                maxLength={HABIT_LABEL_MAX}
                placeholder="習慣名"
                disabled={isFreeCell(i)}
                onChange={(e) => patch(i, { label: e.target.value })}
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  fontSize: 15,
                  fontWeight: 700,
                  color: "#253028",
                  fontFamily: "inherit",
                  background: "transparent",
                }}
              />
              <div style={{ display: "flex", gap: 2 }}>
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => setDraft((prev) => reorderCells(prev, i, i - 1))}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    border: "1px solid #e4efe8",
                    background: i === 0 ? "#f7fbf8" : "white",
                    color: "#4e8f70",
                    fontWeight: 800,
                    cursor: i === 0 ? "default" : "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={i === draft.length - 1}
                  onClick={() => setDraft((prev) => reorderCells(prev, i, i + 1))}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    border: "1px solid #e4efe8",
                    background: i === draft.length - 1 ? "#f7fbf8" : "white",
                    color: "#4e8f70",
                    fontWeight: 800,
                    cursor: i === draft.length - 1 ? "default" : "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  ↓
                </button>
              </div>
            </div>
            {!isFreeCell(i) && (
              <>
                <div style={{ display: "flex", gap: 8, paddingLeft: 44 }}>
                  <input
                    value={cell.note}
                    maxLength={HABIT_NOTE_MAX}
                    placeholder="メモ（例: 2L）"
                    onChange={(e) => patch(i, { note: e.target.value })}
                    style={{
                      flex: 1,
                      border: "1px solid #e4efe8",
                      borderRadius: 8,
                      padding: "6px 8px",
                      fontSize: 12,
                      fontFamily: "inherit",
                      color: "#3d5046",
                    }}
                  />
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={cell.goal || ""}
                    placeholder="回数"
                    onChange={(e) => patch(i, { goal: Number(e.target.value) || 0 })}
                    style={{
                      width: 72,
                      border: "1px solid #e4efe8",
                      borderRadius: 8,
                      padding: "6px 8px",
                      fontSize: 12,
                      fontFamily: "inherit",
                      color: "#3d5046",
                    }}
                  />
                </div>
                <div style={{ display: "flex", gap: 6, paddingLeft: 44, flexWrap: "wrap", alignItems: "center" }}>
                  <select
                    value={cell.category ?? ""}
                    onChange={(e) =>
                      patch(i, {
                        category: (e.target.value || null) as HabitCategoryId | null,
                      })
                    }
                    style={{
                      border: "1px solid #e4efe8",
                      borderRadius: 8,
                      padding: "6px 8px",
                      fontSize: 12,
                      fontFamily: "inherit",
                      color: "#3d5046",
                      background: "white",
                    }}
                  >
                    <option value="">カテゴリなし</option>
                    {HABIT_CATEGORIES.map((id) => (
                      <option key={id} value={id}>
                        {HABIT_CATEGORY_LABEL[id]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => patch(i, { frozen: !cell.frozen })}
                    style={{
                      border: cell.frozen ? "none" : "1px solid #c5ddd0",
                      borderRadius: 8,
                      padding: "6px 10px",
                      background: cell.frozen ? "#7a9182" : "white",
                      color: cell.frozen ? "white" : "#3c7259",
                      fontWeight: 800,
                      fontSize: 12,
                      fontFamily: "inherit",
                      cursor: "pointer",
                    }}
                  >
                    {cell.frozen ? "凍結中" : "凍結する"}
                  </button>
                </div>
              </>
            )}
          </div>
          );
        })}

        <div style={{ padding: "14px 16px", fontSize: 11, color: "#a8bfb4", fontWeight: 600 }}>
          左の⋮⋮をドラッグして並び替えできます（↑↓も利用可）。カテゴリ色はカレンダーの点にも反映されます。
        </div>
      </div>
    </div>
  );
}
