import type { PageScope, PageScopeEntry } from './page-scope.ts';
import { isLightningHost, isRecordId, isSameRecordId } from './record-url.ts';
import type { ChatterTweaks } from './vault.ts';

// 設定のファイルであることを示す値と、ファイルの形式のバージョン。形式を変えたら VERSION を上げ、古い形式も読めるようにする。
const FORMAT = 'readable-chatter-settings';
const VERSION = 1;

/** エクスポートするときのファイル名。 */
export const SETTINGS_FILE_NAME = 'readable-chatter-settings.json';

/** エクスポートとインポートの対象の設定。 */
export type Settings = {
  chatterTweaks: ChatterTweaks;
  pageScope: PageScope;
};

/**
 * - `invalid`: 設定のファイルではないか、内容が正しくない
 * - `unsupportedVersion`: この拡張機能より新しいバージョンでエクスポートしたファイル
 */
export type SettingsParseError = 'invalid' | 'unsupportedVersion';

export type SettingsParseResult = { ok: true; settings: Settings } | { ok: false; error: SettingsParseError };

/** 設定を、エクスポートするファイルの内容(JSON)にする。 */
export function serializeSettings({ chatterTweaks, pageScope }: Settings): string {
  const file = {
    format: FORMAT,
    version: VERSION,
    chatterTweaks: { autoExpand: chatterTweaks.autoExpand, hideSidebar: chatterTweaks.hideSidebar },
    pageScope: {
      mode: pageScope.mode,
      entries: pageScope.entries.map(({ recordId, label, host }) => ({ recordId, label, host })),
    },
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

function parseTweaks(value: unknown): ChatterTweaks | undefined {
  if (!isObject(value) || typeof value.autoExpand !== 'boolean' || typeof value.hideSidebar !== 'boolean') {
    return undefined;
  }
  return { autoExpand: value.autoExpand, hideSidebar: value.hideSidebar };
}

function parseEntry(value: unknown): PageScopeEntry | undefined {
  if (!isObject(value)) {
    return undefined;
  }
  const { recordId, label, host } = value;
  if (typeof recordId !== 'string' || !isRecordId(recordId) || typeof label !== 'string' || typeof host !== 'string' || !isLightningHost(host)) {
    return undefined;
  }
  // 画面の判定では URL のホスト名(小文字)と比べるので、小文字にそろえる。
  return { recordId, label: label || recordId, host: host.toLowerCase() };
}

function parsePageScope(value: unknown): PageScope | undefined {
  if (!isObject(value) || !Array.isArray(value.entries)) {
    return undefined;
  }
  const mode: unknown = value.mode;
  if (mode !== 'allow' && mode !== 'deny') {
    return undefined;
  }
  const entries: PageScopeEntry[] = [];
  for (const item of value.entries) {
    const entry = parseEntry(item);
    if (entry === undefined) {
      return undefined;
    }
    // 手で編集したファイルに同じ画面が重複していても、1 つにまとめる。
    if (!entries.some((other) => other.host === entry.host && isSameRecordId(other.recordId, entry.recordId))) {
      entries.push(entry);
    }
  }
  return { mode, entries };
}

/** インポートするファイルの内容(JSON)を読み、設定として正しいかを検査する。 */
export function parseSettings(text: string): SettingsParseResult {
  const invalid = { ok: false, error: 'invalid' } as const;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return invalid;
  }
  if (!isObject(data) || data.format !== FORMAT || typeof data.version !== 'number' || !Number.isInteger(data.version) || data.version < 1) {
    return invalid;
  }
  if (data.version > VERSION) {
    return { ok: false, error: 'unsupportedVersion' };
  }
  const chatterTweaks = parseTweaks(data.chatterTweaks);
  const pageScope = parsePageScope(data.pageScope);
  if (chatterTweaks === undefined || pageScope === undefined) {
    return invalid;
  }
  return { ok: true, settings: { chatterTweaks, pageScope } };
}
