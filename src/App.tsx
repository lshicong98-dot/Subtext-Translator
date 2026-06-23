import { useState } from "react";
import { analyzeText, type AnalysisResult } from "./lib/claude";

const DIMENSIONS = [
  { key: "hiddenAssumptions" as const, label: "隐藏前提", color: "text-rose-600" },
  { key: "avoidedQuestions" as const, label: "回避的问题", color: "text-orange-600" },
  { key: "powerRelations" as const, label: "权力关系", color: "text-amber-600" },
  { key: "normalizedThings" as const, label: "被正常化的东西", color: "text-yellow-600" },
  { key: "symptom" as const, label: "症状所在", color: "text-violet-600" },
  { key: "anotherPossibility" as const, label: "另一种可能", color: "text-sky-600" },
];

function SkeletonCard({ wide = false }: { wide?: boolean }) {
  return (
    <div className={`rounded-xl border border-stone-200 bg-white p-5 space-y-3 ${wide ? "md:col-span-2" : ""}`}>
      <div className="skeleton h-3 w-20 rounded" />
      <div className="space-y-2">
        <div className="skeleton h-3 w-full rounded" />
        <div className="skeleton h-3 w-5/6 rounded" />
        <div className="skeleton h-3 w-4/6 rounded" />
      </div>
    </div>
  );
}

function SkeletonResult() {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border-2 border-stone-200 bg-stone-100 p-5 space-y-3">
        <div className="skeleton h-3 w-16 rounded" />
        <div className="skeleton h-5 w-full rounded" />
        <div className="skeleton h-5 w-3/4 rounded" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await analyzeText(text.trim());
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "分析失败，请重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white px-6 py-5">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold tracking-tight">怪话翻译器</h1>
          <p className="text-sm text-stone-500 mt-1">粘贴让你感觉怪怪的话，看看它真正在说什么</p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="粘贴广告文案、HR 邮件、网红文章、合同条款……"
            rows={6}
            className="w-full rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-base leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-stone-400 focus:bg-white transition-colors placeholder:text-stone-400"
          />
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-stone-400">{text.length > 0 ? `${text.length} 字` : ""}</span>
            <button
              onClick={handleAnalyze}
              disabled={loading || !text.trim()}
              className="w-full sm:w-auto px-8 py-2.5 bg-stone-900 text-white rounded-lg text-sm font-semibold hover:bg-stone-700 active:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "分析中…" : "开始分析"}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && <SkeletonResult />}

        {result && !loading && (
          <div className="space-y-4 fade-in">
            <div className="rounded-xl border-2 border-stone-900 bg-stone-900 text-white px-6 py-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] mb-3 opacity-50">诚实版本</p>
              <p className="text-lg leading-loose">{result.honestVersion}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DIMENSIONS.map(({ key, label, color }, idx) => (
                <div
                  key={key}
                  className="rounded-xl border border-stone-200 bg-white px-5 py-4 fade-in"
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  <p className={`text-[10px] font-bold uppercase tracking-[0.15em] mb-3 ${color}`}>{label}</p>
                  <ul className="space-y-2.5">
                    {(result[key] as string[]).map((item, i) => (
                      <li key={i} className="text-sm leading-relaxed text-stone-700 flex gap-2.5">
                        <span className="text-stone-300 select-none shrink-0 mt-0.5">·</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {result.disclaimer && (
              <p className="text-xs text-stone-400 leading-relaxed border-t border-stone-200 pt-5 px-1">
                {result.disclaimer}
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
