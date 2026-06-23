import { useRef, useState } from "react";
import { analyzeText, FetchFailedError, type AnalysisResult } from "./lib/claude";
import ShareCard from "./components/ShareCard";

const DIMENSIONS = [
  { key: "hiddenAssumptions" as const, label: "隐藏前提", color: "text-rose-600", highlightKey: "hiddenAssumptionsPhrases" as const, hlBg: "bg-rose-100 border-rose-300", hlPulse: "ring-rose-400" },
  { key: "avoidedQuestions" as const, label: "回避的问题", color: "text-orange-600", highlightKey: "avoidedQuestionsPhrases" as const, hlBg: "bg-orange-100 border-orange-300", hlPulse: "ring-orange-400" },
  { key: "powerRelations" as const, label: "权力关系", color: "text-amber-600", highlightKey: null, hlBg: "", hlPulse: "" },
  { key: "normalizedThings" as const, label: "被正常化的东西", color: "text-yellow-600", highlightKey: null, hlBg: "", hlPulse: "" },
  { key: "symptom" as const, label: "症状所在", color: "text-violet-600", highlightKey: "symptomPhrases" as const, hlBg: "bg-violet-100 border-violet-300", hlPulse: "ring-violet-400" },
  { key: "anotherPossibility" as const, label: "另一种可能", color: "text-sky-600", highlightKey: null, hlBg: "", hlPulse: "" },
];

type HighlightKey = "hiddenAssumptionsPhrases" | "avoidedQuestionsPhrases" | "symptomPhrases";

interface HighlightSpan {
  phrase: string;
  dimKey: typeof DIMENSIONS[number]["key"];
  hlBg: string;
  hlPulse: string;
  label: string;
}

function buildHighlightMap(text: string, result: AnalysisResult): HighlightSpan[] {
  const spans: HighlightSpan[] = [];
  const h = result.highlights;
  if (!h) return spans;

  const mapping: { phrases: string[]; dim: typeof DIMENSIONS[number] }[] = [
    { phrases: h.hiddenAssumptionsPhrases ?? [], dim: DIMENSIONS[0] },
    { phrases: h.avoidedQuestionsPhrases ?? [], dim: DIMENSIONS[1] },
    { phrases: h.symptomPhrases ?? [], dim: DIMENSIONS[4] },
  ];

  for (const { phrases, dim } of mapping) {
    for (const phrase of phrases) {
      if (phrase && text.includes(phrase)) {
        spans.push({ phrase, dimKey: dim.key, hlBg: dim.hlBg, hlPulse: dim.hlPulse, label: dim.label });
      }
    }
  }
  return spans;
}

interface Segment {
  text: string;
  highlight?: HighlightSpan;
}

function segmentText(text: string, spans: HighlightSpan[]): Segment[] {
  if (!spans.length) return [{ text }];

  // sort spans by first occurrence in text, longest first on tie
  const sorted = [...spans].sort((a, b) => {
    const ia = text.indexOf(a.phrase);
    const ib = text.indexOf(b.phrase);
    if (ia !== ib) return ia - ib;
    return b.phrase.length - a.phrase.length;
  });

  const segments: Segment[] = [];
  let cursor = 0;

  for (const span of sorted) {
    const idx = text.indexOf(span.phrase, cursor);
    if (idx === -1 || idx < cursor) continue;
    if (idx > cursor) segments.push({ text: text.slice(cursor, idx) });
    segments.push({ text: span.phrase, highlight: span });
    cursor = idx + span.phrase.length;
  }

  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return segments;
}

function HighlightedText({
  text,
  result,
  activeKey,
  onClickHighlight,
}: {
  text: string;
  result: AnalysisResult;
  activeKey: string | null;
  onClickHighlight: (key: typeof DIMENSIONS[number]["key"]) => void;
}) {
  const spans = buildHighlightMap(text, result);
  const segments = segmentText(text, spans);

  return (
    <div className="rounded-xl border border-stone-200 bg-white px-5 py-4 text-base leading-loose whitespace-pre-wrap break-words">
      {segments.map((seg, i) =>
        seg.highlight ? (
          <mark
            key={i}
            onClick={() => onClickHighlight(seg.highlight!.dimKey)}
            title={seg.highlight.label}
            className={`cursor-pointer rounded px-0.5 border ${seg.highlight.hlBg} transition-all ${
              activeKey === seg.highlight.dimKey
                ? `ring-2 ${seg.highlight.hlPulse}`
                : "hover:opacity-80"
            }`}
          >
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-3">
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
        {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    </div>
  );
}

export default function App() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [fetchFailed, setFetchFailed] = useState(false);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  async function handleAnalyze() {
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setActiveKey(null);
    setFetchFailed(false);
    try {
      const res = await analyzeText(text.trim());
      setResult(res);
    } catch (e) {
      if (e instanceof FetchFailedError) {
        setFetchFailed(true);
        setError(e.message);
      } else {
        setError(e instanceof Error ? e.message : "分析失败，请重试");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleClickHighlight(key: typeof DIMENSIONS[number]["key"]) {
    setActiveKey(key);
    const el = cardRefs.current[key];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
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
        {/* 输入区 */}
        {!result && !loading && (
          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="粘贴广告文案、HR 邮件、网红文章、合同条款……&#10;也可以直接粘贴网页 URL"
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
                开始分析
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className={`rounded-xl border px-5 py-4 text-sm ${fetchFailed ? "border-amber-200 bg-amber-50 text-amber-800" : "border-red-200 bg-red-50 text-red-700"}`}>
            <p>{error}</p>
            {fetchFailed && (
              <p className="mt-2 text-amber-600">提示：公众号、知乎等平台需要登录才能抓取，建议手动复制文章内容粘贴。</p>
            )}
          </div>
        )}

        {loading && <SkeletonResult />}

        {result && !loading && (
          <div className="space-y-4 fade-in">
            {/* 原文高亮区 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs text-stone-400 font-medium">原文（点击高亮部分跳转到对应分析）</p>
                <div className="flex items-center gap-3">
                  <ShareCard text={text} result={result} />
                  <button
                    onClick={() => { setResult(null); setActiveKey(null); }}
                    className="text-xs text-stone-400 hover:text-stone-600 transition-colors"
                  >
                    重新输入 →
                  </button>
                </div>
              </div>
              <HighlightedText
                text={text}
                result={result}
                activeKey={activeKey}
                onClickHighlight={handleClickHighlight}
              />
              {result.highlights && (
                <div className="flex flex-wrap gap-2 mt-1">
                  {[
                    { key: "hiddenAssumptionsPhrases" as HighlightKey, label: "隐藏前提", bg: "bg-rose-100 text-rose-700 border-rose-200" },
                    { key: "avoidedQuestionsPhrases" as HighlightKey, label: "回避的问题", bg: "bg-orange-100 text-orange-700 border-orange-200" },
                    { key: "symptomPhrases" as HighlightKey, label: "症状所在", bg: "bg-violet-100 text-violet-700 border-violet-200" },
                  ].filter(({ key }) => (result.highlights?.[key]?.length ?? 0) > 0).map(({ label, bg }) => (
                    <span key={label} className={`text-[10px] px-2 py-0.5 rounded border font-medium ${bg}`}>{label}</span>
                  ))}
                </div>
              )}
            </div>

            {/* 诚实版本 */}
            <div className="rounded-xl border-2 border-stone-900 bg-stone-900 text-white px-6 py-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] mb-3 opacity-50">诚实版本</p>
              <p className="text-lg leading-loose">{result.honestVersion}</p>
            </div>

            {/* 六维分析 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DIMENSIONS.map(({ key, label, color }, idx) => (
                <div
                  key={key}
                  ref={(el) => { cardRefs.current[key] = el; }}
                  className={`rounded-xl border bg-white px-5 py-4 fade-in transition-all duration-300 ${
                    activeKey === key ? "border-stone-400 shadow-md ring-2 ring-stone-300" : "border-stone-200"
                  }`}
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
