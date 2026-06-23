import { useState } from "react";
import { analyzeText, type AnalysisResult } from "./lib/claude";

const DIMENSIONS = [
  { key: "hiddenAssumptions" as const, label: "隐藏前提" },
  { key: "avoidedQuestions" as const, label: "回避的问题" },
  { key: "powerRelations" as const, label: "权力关系" },
  { key: "normalizedThings" as const, label: "被正常化的东西" },
  { key: "symptom" as const, label: "症状所在" },
  { key: "anotherPossibility" as const, label: "另一种可能" },
];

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
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      <header className="border-b border-stone-200 px-6 py-4">
        <h1 className="text-xl font-semibold tracking-tight">怪话翻译器</h1>
        <p className="text-sm text-stone-500 mt-0.5">粘贴让你感觉怪怪的话，看看它真正在说什么</p>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        <div className="space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="粘贴让你感觉怪怪的话…"
            rows={6}
            className="w-full rounded-lg border border-stone-300 bg-white px-4 py-3 text-base resize-none focus:outline-none focus:ring-2 focus:ring-stone-400 placeholder:text-stone-400"
          />
          <button
            onClick={handleAnalyze}
            disabled={loading || !text.trim()}
            className="px-6 py-2.5 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "分析中…" : "开始分析"}
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <div className="rounded-lg border-2 border-stone-900 bg-stone-900 text-white px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-widest mb-2 opacity-60">诚实版本</p>
              <p className="text-lg leading-relaxed">{result.honestVersion}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DIMENSIONS.map(({ key, label }) => (
                <div key={key} className="rounded-lg border border-stone-200 bg-white px-5 py-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 mb-3">{label}</p>
                  <ul className="space-y-2">
                    {(result[key] as string[]).map((item, i) => (
                      <li key={i} className="text-sm leading-relaxed text-stone-700 flex gap-2">
                        <span className="text-stone-300 select-none mt-0.5">·</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {result.disclaimer && (
              <p className="text-xs text-stone-400 leading-relaxed border-t border-stone-200 pt-4">
                {result.disclaimer}
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
