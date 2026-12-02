import type { PageScope } from './page-scope.ts';

export type ChatterTweaks = {
  /** 「投稿を展開」を自動でクリックする。 */
  autoExpand: boolean;
  /** 右側の列(グループの詳細、ファイル、メンバーなど)を隠す。 */
  hideSidebar: boolean;
};

export const vault = {
  chatterTweaks: storage.defineItem<ChatterTweaks>('local:chatterTweaks', {
    fallback: { autoExpand: true, hideSidebar: true },
    version: 1,
  }),
  pageScope: storage.defineItem<PageScope>('local:pageScope', {
    fallback: { mode: 'allow', entries: [] },
    version: 1,
  }),
} as const;
