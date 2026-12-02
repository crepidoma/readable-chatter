import type { ReactNode } from 'react';

import './App.css';

type SelectableTableProps = {
  selection: RowSelection;
  headers: { key: string; label: string }[];
  /** 選択した項目にまとめて行う操作のボタンの文言。選択した件数を受け取る。 */
  bulkActionLabel: (count: number) => string;
  onBulkAction: (ids: string[]) => void;
  children: ReactNode;
};

/** 先頭の列にチェックボックスを置き、選択した行にまとめて操作できる表。 */
function SelectableTable({ selection, headers, bulkActionLabel, onBulkAction, children }: SelectableTableProps) {
  return (
    <div className="stack table-wrapper">
      <table>
        <thead>
          <tr>
            <th className="select">
              <input
                type="checkbox"
                aria-label={i18n.t('options.selectAll')}
                checked={selection.allSelected}
                onChange={(event) => selection.setAllSelected(event.target.checked)}
              />
            </th>
            {headers.map(({ key, label }) => (
              <th key={key}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
      <button type="button" disabled={selection.selectedIds.length === 0} onClick={() => onBulkAction(selection.selectedIds)}>
        {bulkActionLabel(selection.selectedIds.length)}
      </button>
    </div>
  );
}

function SelectCell({ selection, id, label }: { selection: RowSelection; id: string; label: string }) {
  return (
    <td className="select">
      <input
        type="checkbox"
        aria-label={i18n.t('options.selectEntry', [label])}
        checked={selection.isSelected(id)}
        onChange={(event) => selection.setSelected(id, event.target.checked)}
      />
    </td>
  );
}

function OrgsTable({ origins }: { origins: string[] }) {
  const selection = useRowSelection(origins);

  const disable = (targets: string[]) => {
    void browser.permissions.remove({ origins: targets });
    selection.clear();
  };

  if (origins.length === 0) {
    return <p className="hint">{i18n.t('options.noOrgs')}</p>;
  }

  return (
    <SelectableTable
      selection={selection}
      headers={[
        { key: 'org', label: i18n.t('options.columnOrg') },
        { key: 'actions', label: '' },
      ]}
      bulkActionLabel={(count) => i18n.t('options.disableSelected', [String(count)])}
      onBulkAction={disable}
    >
      {origins.map((origin) => {
        const host = hostOfOriginPattern(origin) ?? origin;
        return (
          <tr key={origin}>
            <SelectCell selection={selection} id={origin} label={host} />
            <td>
              <a href={`https://${host}/`} target="_blank" rel="noreferrer">
                {host}
              </a>
            </td>
            <td className="actions">
              <button type="button" onClick={() => disable([origin])}>
                {i18n.t('options.disableOrg')}
              </button>
            </td>
          </tr>
        );
      })}
    </SelectableTable>
  );
}

function EntriesTable({ scope }: { scope: PageScope }) {
  const { entries } = scope;
  const selection = useRowSelection(entries.map(pageScopeEntryKey));

  const remove = (keys: string[]) => {
    const removing = new Set(keys);
    void vault.pageScope.setValue({ ...scope, entries: entries.filter((entry) => !removing.has(pageScopeEntryKey(entry))) });
    selection.clear();
  };

  if (entries.length === 0) {
    return <p className="hint">{i18n.t('options.noEntries')}</p>;
  }

  return (
    <SelectableTable
      selection={selection}
      headers={[
        { key: 'name', label: i18n.t('options.columnName') },
        { key: 'kind', label: i18n.t('options.columnKind') },
        { key: 'org', label: i18n.t('options.columnOrg') },
        { key: 'actions', label: '' },
      ]}
      bulkActionLabel={(count) => i18n.t('options.removeSelected', [String(count)])}
      onBulkAction={remove}
    >
      {entries.map((entry) => (
        <tr key={pageScopeEntryKey(entry)}>
          <SelectCell selection={selection} id={pageScopeEntryKey(entry)} label={entry.label} />
          <td>
            <a href={recordPageUrl(entry.host, entry.recordId)} target="_blank" rel="noreferrer">
              {entry.label}
            </a>
          </td>
          <td>{i18n.t(`common.kind.${recordKind(entry.recordId)}`)}</td>
          <td className="hint">{entry.host}</td>
          <td className="actions">
            <button type="button" onClick={() => remove([pageScopeEntryKey(entry)])}>
              {i18n.t('options.remove')}
            </button>
          </td>
        </tr>
      ))}
    </SelectableTable>
  );
}

/** 登録した画面があるのに、まだ有効にしていない組織。インポートした設定の組織を、ここから有効にできる。 */
function PendingOrgs({ origins, entries }: { origins: string[]; entries: PageScopeEntry[] }) {
  const [denied, setDenied] = useState(false);
  const hosts = [...new Set(entries.map((entry) => entry.host))].filter((host) => !origins.includes(originPatternForHost(host)));

  // 権限の確認は利用者の操作から求める必要があるので、ボタンのクリックで呼ぶ。
  const enable = async (host: string) => {
    setDenied(!(await browser.permissions.request({ origins: [originPatternForHost(host)] })));
  };

  if (hosts.length === 0) {
    return null;
  }
  return (
    <div className="notice stack">
      <p>{i18n.t('options.pendingOrgsDescription')}</p>
      <ul className="pending-orgs">
        {hosts.map((host) => (
          <li key={host}>
            <span>{host}</span>
            <button type="button" onClick={() => void enable(host)}>
              {i18n.t('options.enableOrg')}
            </button>
          </li>
        ))}
      </ul>
      {denied && <p className="error">{i18n.t('options.enableOrgDenied')}</p>}
    </div>
  );
}

type TransferStatus = { kind: 'done' | 'error'; message: string };

/** 設定をファイルにエクスポートし、ファイルからインポートする。インポートすると、今の設定は置き換わる。 */
function SettingsTransfer({ tweaks, scope }: { tweaks: ChatterTweaks; scope: PageScope }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ fileName: string; settings: Settings }>();
  const [status, setStatus] = useState<TransferStatus>();

  const exportSettings = () => {
    const blob = new Blob([serializeSettings({ chatterTweaks: tweaks, pageScope: scope })], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = SETTINGS_FILE_NAME;
    link.click();
    // ダウンロードが始まる前に URL を無効にしないように、クリックの処理が終わってから解放する。
    setTimeout(() => URL.revokeObjectURL(url));
  };

  const readFile = async (file: File) => {
    setPending(undefined);
    setStatus(undefined);
    let text: string;
    try {
      text = await file.text();
    } catch (error) {
      console.error('Failed to read the settings file.', error);
      setStatus({ kind: 'error', message: i18n.t('options.importFailed') });
      return;
    }
    const result = parseSettings(text);
    if (!result.ok) {
      const message = result.error === 'unsupportedVersion' ? i18n.t('options.importUnsupportedVersion') : i18n.t('options.importInvalid');
      setStatus({ kind: 'error', message });
      return;
    }
    setPending({ fileName: file.name, settings: result.settings });
  };

  const importSettings = async (settings: Settings) => {
    setPending(undefined);
    try {
      await Promise.all([vault.chatterTweaks.setValue(settings.chatterTweaks), vault.pageScope.setValue(settings.pageScope)]);
      setStatus({ kind: 'done', message: i18n.t('options.importDone') });
    } catch (error) {
      console.error('Failed to save the imported settings.', error);
      setStatus({ kind: 'error', message: i18n.t('options.importFailed') });
    }
  };

  return (
    <div className="stack">
      <div className="check">
        <button type="button" onClick={exportSettings}>
          {i18n.t('options.exportSettings')}
        </button>
        <button type="button" onClick={() => fileInput.current?.click()}>
          {i18n.t('options.importSettings')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            // 同じファイルを選び直しても change が発火するように、選択を空にする。
            event.target.value = '';
            if (file !== undefined) {
              void readFile(file);
            }
          }}
        />
      </div>
      {pending !== undefined && (
        <div className="notice stack">
          <p>{i18n.t('options.importConfirm', [pending.fileName, String(pending.settings.pageScope.entries.length)])}</p>
          <div className="check">
            <button type="button" className="primary" onClick={() => void importSettings(pending.settings)}>
              {i18n.t('options.importApply')}
            </button>
            <button type="button" onClick={() => setPending(undefined)}>
              {i18n.t('options.importCancel')}
            </button>
          </div>
        </div>
      )}
      {status !== undefined && (
        <p className={status.kind === 'error' ? 'error' : undefined} role={status.kind === 'error' ? 'alert' : 'status'}>
          {status.message}
        </p>
      )}
    </div>
  );
}

function App() {
  const origins = useLightningOrigins();
  const tweaks = useStoredValue(vault.chatterTweaks);
  const scope = useStoredValue(vault.pageScope);

  if (origins === undefined || tweaks === undefined || scope === undefined) {
    return null;
  }

  const setMode = (mode: PageScopeMode) => void vault.pageScope.setValue({ ...scope, mode });

  return (
    <main className="stack">
      <h1>{i18n.t('options.title')}</h1>

      <section className="stack">
        <h2>{i18n.t('options.orgsHeading')}</h2>
        <p className="hint">{i18n.t('options.orgsDescription')}</p>
        <OrgsTable origins={origins} />
        <PendingOrgs origins={origins} entries={scope.entries} />
      </section>

      <section className="stack">
        <h2>{i18n.t('common.tweaksHeading')}</h2>
        <TweaksToggles tweaks={tweaks} />
      </section>

      <section className="stack">
        <h2>{i18n.t('options.scopeHeading')}</h2>
        <div className="stack">
          <label className="check">
            <input type="radio" name="scope-mode" checked={scope.mode === 'allow'} onChange={() => setMode('allow')} />
            {i18n.t('options.scopeAllow')}
          </label>
          <label className="check">
            <input type="radio" name="scope-mode" checked={scope.mode === 'deny'} onChange={() => setMode('deny')} />
            {i18n.t('options.scopeDeny')}
          </label>
        </div>
      </section>

      <section className="stack">
        <h2>{i18n.t('options.entriesHeading')}</h2>
        <p className="hint">{i18n.t('options.entriesDescription')}</p>
        <EntriesTable scope={scope} />
      </section>

      <section className="stack">
        <h2>{i18n.t('options.transferHeading')}</h2>
        <p className="hint">{i18n.t('options.transferDescription')}</p>
        <SettingsTransfer tweaks={tweaks} scope={scope} />
      </section>
    </main>
  );
}

export default App;
