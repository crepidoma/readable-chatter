import type { Browser } from 'wxt/browser';

// 利用者が許可した組織にだけ登録する content script。ファイル名は、WXT が entrypoints の名前から付ける。
const CHATTER_SCRIPTS: Browser.scripting.RegisteredContentScript[] = [
  { id: 'chatter-tweaks', js: ['content-scripts/chatter-tweaks.js'], runAt: 'document_idle' },
  { id: 'chatter-focus', js: ['content-scripts/chatter-focus.js'], runAt: 'document_start', world: 'MAIN' },
];
const CHATTER_SCRIPT_IDS = CHATTER_SCRIPTS.map((script) => script.id);

/** 許可されている組織にだけ、Chatter 画面の補正の content script を登録する。 */
async function syncChatterScripts(): Promise<void> {
  const { origins = [] } = await browser.permissions.getAll();
  const matches = origins.filter((origin) => isLightningOriginPattern(origin));
  // 拡張機能の更新で content script の構成が変わることもあるので、登録済みのものは消してから登録し直す。
  const registered = await browser.scripting.getRegisteredContentScripts({ ids: CHATTER_SCRIPT_IDS });
  if (registered.length > 0) {
    await browser.scripting.unregisterContentScripts({ ids: registered.map((script) => script.id) });
  }
  if (matches.length > 0) {
    await browser.scripting.registerContentScripts(CHATTER_SCRIPTS.map((script) => ({ ...script, matches, persistAcrossSessions: true })));
  }
}

export default defineBackground(() => {
  // インストール直後と権限の変更が重なると登録が並行して走り、同じ ID の二重登録でエラーになるので、順番に実行する。
  let queue = Promise.resolve();
  const scheduleSync = () => {
    queue = queue.then(syncChatterScripts).catch((error: unknown) => {
      console.error('Failed to register the Chatter content scripts.', error);
    });
  };

  browser.runtime.onInstalled.addListener(scheduleSync);
  browser.runtime.onStartup.addListener(scheduleSync);
  browser.permissions.onAdded.addListener(scheduleSync);
  browser.permissions.onRemoved.addListener(scheduleSync);
});
