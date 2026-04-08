/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
