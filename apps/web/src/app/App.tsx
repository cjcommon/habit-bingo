import { useState } from "react";
import type { Tab } from "@habit-bingo/types";
import { toMonthKey } from "@habit-bingo/utils";

export function App() {
  const [tab, setTab] = useState<Tab>("bingo");
  const month = toMonthKey();

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-md flex-col">
      <header className="flex items-center justify-between px-4 pb-2 pt-6">
        <div>
          <p className="text-xs tracking-wide text-[var(--color-muted)]">
            {month.replace("-", "年")}月
          </p>
          <h1 className="text-xl font-bold text-[var(--color-sage)]">
            習慣ビンゴ
          </h1>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col px-4 pb-24">
        {tab === "bingo" ? (
          <section className="flex flex-1 flex-col gap-4">
            <p className="text-sm text-[var(--color-muted)]">
              マスを編集して、できた習慣にスタンプしましょう。記録はカレンダーにも残ります。
            </p>
            <div className="grid flex-1 grid-cols-3 gap-2">
              {Array.from({ length: 9 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className="aspect-square rounded-2xl border border-[var(--color-sage)]/25 bg-white/70 text-sm text-[var(--color-muted)]"
                >
                  マス {i + 1}
                </button>
              ))}
            </div>
            <p className="text-center text-sm text-[var(--color-sage)]">
              ※ 骨格のみ。FigmaMake デザイン後に実装予定
            </p>
          </section>
        ) : (
          <section className="flex flex-1 flex-col gap-3">
            <p className="text-sm text-[var(--color-muted)]">
              スタンプ履歴を月カレンダーで振り返ります。
            </p>
            <div className="rounded-2xl bg-white/70 p-4 text-sm text-[var(--color-muted)]">
              カレンダー画面のプレースホルダ
            </div>
          </section>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 border-t border-black/5 bg-white/90 backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-2">
          <button
            type="button"
            onClick={() => setTab("bingo")}
            className={`py-3 text-sm font-medium ${
              tab === "bingo"
                ? "text-[var(--color-sage)]"
                : "text-[var(--color-muted)]"
            }`}
          >
            ビンゴ
          </button>
          <button
            type="button"
            onClick={() => setTab("calendar")}
            className={`py-3 text-sm font-medium ${
              tab === "calendar"
                ? "text-[var(--color-sage)]"
                : "text-[var(--color-muted)]"
            }`}
          >
            カレンダー
          </button>
        </div>
      </nav>
    </div>
  );
}
