import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import type { AnalysisResult } from "../lib/claude";

interface Props {
  text: string;
  result: AnalysisResult;
}

function truncate(str: string, max: number) {
  return str.length > max ? str.slice(0, max) + "…" : str;
}

export default function ShareCard({ text, result }: Props) {
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // 取最核心的1-2条结论（症状所在优先，其次隐藏前提）
  const keyPoints = [
    ...(result.symptom.slice(0, 1)),
    ...(result.hiddenAssumptions.slice(0, 1)),
  ].slice(0, 2);

  async function handleDownload() {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
      });
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = "怪话翻译器.png";
      a.click();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-300 bg-white text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        生成分享卡片
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-sm space-y-4" onClick={(e) => e.stopPropagation()}>
            {/* 预览卡片 */}
            <div
              ref={cardRef}
              className="rounded-2xl overflow-hidden"
              style={{
                background: "linear-gradient(135deg, #1c1917 0%, #292524 60%, #1c1917 100%)",
                padding: "32px",
                fontFamily: '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif',
              }}
            >
              {/* 水印标题 */}
              <div style={{ marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "0.12em", color: "rgba(255,255,255,0.35)", textTransform: "uppercase" }}>
                  怪话翻译器
                </span>
                <span style={{ flex: 1, height: "1px", background: "rgba(255,255,255,0.1)" }} />
              </div>

              {/* 原文摘要 */}
              <div style={{ marginBottom: "20px" }}>
                <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.4)", marginBottom: "8px", letterSpacing: "0.05em" }}>原文</p>
                <p style={{ fontSize: "14px", lineHeight: 1.7, color: "rgba(255,255,255,0.75)", fontStyle: "italic" }}>
                  「{truncate(text, 80)}」
                </p>
              </div>

              {/* 分隔线 */}
              <div style={{ height: "1px", background: "rgba(255,255,255,0.1)", marginBottom: "20px" }} />

              {/* 诚实版本 */}
              <div style={{ marginBottom: "20px" }}>
                <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.4)", marginBottom: "8px", letterSpacing: "0.05em" }}>它真正在说</p>
                <p style={{ fontSize: "15px", lineHeight: 1.75, color: "#ffffff", fontWeight: 500 }}>
                  {truncate(result.honestVersion, 100)}
                </p>
              </div>

              {/* 核心结论 */}
              {keyPoints.length > 0 && (
                <div>
                  <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.4)", marginBottom: "10px", letterSpacing: "0.05em" }}>解构要点</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {keyPoints.map((point, i) => (
                      <div key={i} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                        <span style={{ color: "rgba(255,255,255,0.25)", fontSize: "14px", lineHeight: 1.6, flexShrink: 0 }}>·</span>
                        <p style={{ fontSize: "13px", lineHeight: 1.65, color: "rgba(255,255,255,0.65)" }}>
                          {truncate(point, 60)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 底部域名 */}
              <div style={{ marginTop: "24px", paddingTop: "16px", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                <p style={{ fontSize: "10px", color: "rgba(255,255,255,0.2)", letterSpacing: "0.08em" }}>
                  subtext-translator.vercel.app
                </p>
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex gap-3">
              <button
                onClick={() => setOpen(false)}
                className="flex-1 py-2.5 rounded-lg border border-stone-300 bg-white text-sm font-medium text-stone-600 hover:bg-stone-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="flex-1 py-2.5 rounded-lg bg-stone-900 text-white text-sm font-semibold hover:bg-stone-700 disabled:opacity-50 transition-colors"
              >
                {downloading ? "生成中…" : "下载 PNG"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
