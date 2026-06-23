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
  _fetchedFromURL?: boolean;
}

export class FetchFailedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FetchFailedError";
  }
}

export async function analyzeText(text: string): Promise<AnalysisResult> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  const data = await res.json();

  if (!res.ok) {
    if (data.fetchFailed) throw new FetchFailedError(data.error);
    throw new Error(data.error || "分析失败，请重试");
  }

  return data as AnalysisResult;
}
