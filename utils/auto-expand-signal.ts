// 自動展開した時刻(Date.now() の値)を、<html> のこの属性で isolated world から main world に伝える。
export const AUTO_EXPANDED_AT_ATTRIBUTE = 'data-readable-chatter-auto-expanded-at';

// 展開してから、Chatter が投稿にフォーカスを移し終えるまでの時間の上限。
// これより後のフォーカスは、利用者の操作によるものとみなす。
export const FOCUS_AFTER_EXPAND_MS = 3000;

// 展開した投稿の本文の要素。Chatter は展開した後にここへフォーカスを移し、その位置までスクロールする。
export const EXPANDED_BODY_SELECTOR = '.cuf-body';
