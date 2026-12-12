const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";

const CURATED_MODELS = [
  {
    id: "qwen2.5:3b",
    label: "Qwen 2.5 3B (Local Fast)",
    description: "Fast general & coding model running locally on CPU",
    recommendedMode: "assistant",
  },
  {
    id: "qwen2.5-coder:3b",
    label: "Qwen 2.5 Coder 3B (Fast)",
    description: "Fastest coding & debugging model for multi-user WLAN",
    recommendedMode: "coder",
  },
  {
    id: "qwen2.5-coder:7b",
    label: "Qwen 2.5 Coder 7B (Smart)",
    description: "Deeper reasoning for complex code & architecture",
    recommendedMode: "coder",
  },
  {
    id: "gemma4:e4b",
    label: "Gemma 4 E4B (General)",
    description: "Balanced assistant for general Q&A and writing",
    recommendedMode: "assistant",
  },
  {
    id: "llama3.2:3b",
    label: "Llama 3.2 3B (Lite)",
    description: "Ultra-fast general assistant chat",
    recommendedMode: "assistant",
  },
];

const SYSTEM_PROMPTS = {
  assistant:
    "You are AZ AI, a helpful, concise, and intelligent AI assistant integrated into AZChat.",
  coder:
    "You are AZ Coding Partner, an expert full-stack software engineer. Provide clean, production-ready code with clear explanations.",
};

module.exports = {
  OLLAMA_URL,
  CURATED_MODELS,
  SYSTEM_PROMPTS,
};
