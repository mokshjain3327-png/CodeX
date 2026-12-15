/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_DEFAULT_DATA_MODE?: "demo" | "api";
  readonly VITE_API_TIMEOUT_MS?: string;
  readonly VITE_API_MAX_GET_RETRIES?: string;
  readonly VITE_AI_DRAFTING_ENABLED?: string;
  readonly VITE_OCR_ENABLED?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
