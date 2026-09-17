import { parseRoutineDeterministically, type AiExtractionResult } from "./engine/parser";

export type { AiExtractionResult };

export const extractRoutineChunk = async ({ data }: { data: any }) => {
  const text = data.text || (data.images ? "Mock OCR Text" : "");
  return parseRoutineDeterministically(text, data.kind);
};

export const aiProviderStatus = async () => {
  return { configured: true, provider: "Algorithmic Engine", model: "Deterministic Core v3.0" };
};
