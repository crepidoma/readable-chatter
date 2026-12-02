import type { Browser } from 'wxt/browser';

import './App.css';

type ActiveTab = Pick<Browser.tabs.Tab, 'id' | 'url' | 'title'>;

function useActiveTab(): ActiveTab | undefined {
  const [tab, setTab] = useState<ActiveTab>();
  useEffect(() => {
    // activeTab 権限で、ポップアップを開いたタブの URL を読める。
    void browser.tabs.query({ active: true, currentWindow: true }).then(([active]) => setTab(active ?? {}));
  }, []);
  return tab;
}

type OrgSectionProps = {
  tab: ActiveTab;
  originPattern: string;
  enabled: boolean;
};

function OrgSection({ tab, originPattern, enabled }: OrgSectionProps) {
  const [result, setResult] = useState<'granted' | 'denied'>();

  const enable = async () => {
    setResult((await browser.permissions.request({ origins: [originPattern] })) ? 'granted' : 'denied');
  };

  if (result === 'granted') {
    return (
      <section className="notice stack">
        <p>{i18n.t('popup.orgEnabled')}</p>
        <button type="button" onClick={() => tab.id !== undefined && void browser.tabs.reload(tab.id)}>
          {i18n.t('popup.reload')}
        </button>
      </section>
    );
  }
  if (enabled) {
    return null;
  }
  return (
    <section className="notice stack">
      <p>{i18n.t('popup.orgDisabled', [hostOfOriginPattern(originPattern) ?? ''])}</p>
      {result === 'denied' && <p className="error">{i18n.t('popup.enableOrgDenied')}</p>}
      <button type="button" className="primary" onClick={() => void enable()}>
        {i18n.t('popup.enableOrg')}
      </button>
    </section>
  );
}

type PageSectionProps = {
  tab: ActiveTab;
  url: string;
  scope: PageScope;
};

function PageSection({ tab, url, scope }: PageSectionProps) {
  const recordId = extractRecordId(url);
  const host = new URL(url).hostname;
  const listedEntry = findListedEntry(url, scope.entries);
  const listed = listedEntry !== undefined;
  const inScope = isPageInScope(url, scope);

  const toggle = () => {
    if (recordId === undefined) {
      return;
    }
    const entries = listed
      ? scope.entries.filter((entry) => entry !== listedEntry)
      : [...scope.entries, { recordId, label: pageLabelFromTitle(tab.title ?? '') || recordId, host }];
    void vault.pageScope.setValue({ ...scope, entries });
  };

  const buttonLabel =
    scope.mode === 'allow' ? i18n.t(listed ? 'popup.allowRemove' : 'popup.allowAdd') : i18n.t(listed ? 'popup.denyRemove' : 'popup.denyAdd');

  return (
    <section className="stack">
      <p>{i18n.t(inScope ? 'popup.pageInScope' : 'popup.pageOutOfScope')}</p>
      {recordId === undefined ? (
        <p className="hint">{i18n.t('popup.notRecordPage')}</p>
      ) : (
        <button type="button" onClick={toggle}>
          {buttonLabel}
        </button>
      )}
    </section>
  );
}

function App() {
  const tab = useActiveTab();
  const origins = useLightningOrigins();
  const tweaks = useStoredValue(vault.chatterTweaks);
  const scope = useStoredValue(vault.pageScope);

  if (tab === undefined || origins === undefined || tweaks === undefined || scope === undefined) {
    return null;
  }

  const url = tab.url ?? '';
  const originPattern = lightningOriginPattern(url);
  const orgEnabled = originPattern !== undefined && origins.includes(originPattern);
  const recordId = extractRecordId(url);

  return (
    <main className="stack">
      {/* ポップアップは今開いている画面に関する操作なので、どの画面についての操作かを見出しにする。 */}
      <header className="page-header">
        <p className="hint">{i18n.t('extName')}</p>
        {originPattern !== undefined && <h1>{pageLabelFromTitle(tab.title ?? '')}</h1>}
        {recordId !== undefined && <p className="hint">{i18n.t(`common.kind.${recordKind(recordId)}`)}</p>}
      </header>

      {originPattern === undefined ? (
        <p className="hint">{i18n.t('popup.openSalesforce')}</p>
      ) : (
        <OrgSection tab={tab} originPattern={originPattern} enabled={orgEnabled} />
      )}

      {orgEnabled && <PageSection tab={tab} url={url} scope={scope} />}

      <TweaksToggles tweaks={tweaks} />

      <button type="button" className="link" onClick={() => void browser.runtime.openOptionsPage()}>
        {i18n.t('popup.openOptions')}
      </button>
    </main>
  );
}

export default App;
