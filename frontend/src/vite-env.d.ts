/// <reference types="vite/client" />

declare module 'virtual:custom-aari' {
  export interface CustomAariFolderEntry {
    fileName: string;
    url: string;
  }
  const entries: CustomAariFolderEntry[];
  export default entries;
}
