export interface AnalysisResult {
  hiddenAssumptions: string[];
  avoidedQuestions: string[];
  powerRelations: string[];
  normalizedThings: string[];
  symptom: string[];
  honestVersion: string;
  anotherPossibility: string[];
  disclaimer: string;
  highlights?: {
    hiddenAssumptionsPhrases: string[];
    avoidedQuestionsPhrases: string[];
    symptomPhrases: string[];
  };
}

export async function analyzeText(text: string): Promise<AnalysisResult> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "分析失败，请重试");
  }

  return data as AnalysisResult;
}
