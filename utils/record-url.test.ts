import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  extractRecordId,
  feedSelectorForRecord,
  hostOfOriginPattern,
  isLightningHost,
  isLightningOriginPattern,
  isRecordId,
  isSameRecordId,
  lightningOriginPattern,
  originPatternForHost,
  recordKind,
  recordPageUrl,
} from './record-url.ts';

describe('lightningOriginPattern', () => {
  it('本番組織の Lightning の URL からホスト権限のパターンを返す', () => {
    assert.equal(lightningOriginPattern('https://example.lightning.force.com/lightning/page/home'), 'https://example.lightning.force.com/*');
  });

  it('sandbox の Lightning の URL からホスト権限のパターンを返す', () => {
    assert.equal(
      lightningOriginPattern('https://example--dev.sandbox.lightning.force.com/lightning/page/home'),
      'https://example--dev.sandbox.lightning.force.com/*',
    );
  });

  it('Lightning 以外の URL では undefined を返す', () => {
    assert.equal(lightningOriginPattern('https://example.my.salesforce.com/home/home.jsp'), undefined);
    assert.equal(lightningOriginPattern('https://lightning.force.com.example.com/'), undefined);
    assert.equal(lightningOriginPattern('http://example.lightning.force.com/'), undefined);
    assert.equal(lightningOriginPattern('chrome://extensions/'), undefined);
    assert.equal(lightningOriginPattern('not a url'), undefined);
  });
});

describe('isLightningOriginPattern', () => {
  it('Lightning のホスト権限のパターンを判定する', () => {
    assert.equal(isLightningOriginPattern('https://example.lightning.force.com/*'), true);
    assert.equal(isLightningOriginPattern('https://example--dev.sandbox.lightning.force.com/*'), true);
  });

  it('Lightning 以外や、ワイルドカードのホストは false を返す', () => {
    assert.equal(isLightningOriginPattern('https://example.my.salesforce.com/*'), false);
    assert.equal(isLightningOriginPattern('https://*.lightning.force.com/*'), false);
    assert.equal(isLightningOriginPattern('https://example.lightning.force.com/lightning/*'), false);
  });
});

describe('hostOfOriginPattern', () => {
  it('ホスト権限のパターンからホスト名を取り出す', () => {
    assert.equal(hostOfOriginPattern('https://example.lightning.force.com/*'), 'example.lightning.force.com');
  });
});

describe('isLightningHost', () => {
  it('本番組織と sandbox の Lightning のホスト名を受け付ける', () => {
    assert.equal(isLightningHost('example.lightning.force.com'), true);
    assert.equal(isLightningHost('example--dev.sandbox.lightning.force.com'), true);
  });

  it('Lightning 以外のホスト名は受け付けない', () => {
    assert.equal(isLightningHost('example.my.salesforce.com'), false);
    assert.equal(isLightningHost('lightning.force.com.example.com'), false);
    assert.equal(isLightningHost('https://example.lightning.force.com'), false);
  });
});

describe('isRecordId', () => {
  it('15 桁と 18 桁の英数字を受け付ける', () => {
    assert.equal(isRecordId('0F9000000000001'), true);
    assert.equal(isRecordId('0F9000000000001AAA'), true);
  });

  it('桁数が違うものや英数字以外を含むものは受け付けない', () => {
    assert.equal(isRecordId('0F900000000001'), false);
    assert.equal(isRecordId('0F9000000000001AA'), false);
    assert.equal(isRecordId('0F9000000000001-AA'), false);
  });
});

describe('originPatternForHost', () => {
  it('ホスト名から、その組織のホスト権限のパターンを作る', () => {
    assert.equal(originPatternForHost('example.lightning.force.com'), 'https://example.lightning.force.com/*');
  });
});

describe('extractRecordId', () => {
  it('オブジェクト名を含むレコードページの URL から ID を取り出す', () => {
    assert.equal(extractRecordId('https://example.lightning.force.com/lightning/r/CollaborationGroup/0F9000000000001AAA/view'), '0F9000000000001AAA');
  });

  it('オブジェクト名を含まないレコードページの URL から ID を取り出す', () => {
    assert.equal(extractRecordId('https://example.lightning.force.com/lightning/r/0TO000000000001AAA/view'), '0TO000000000001AAA');
  });

  it('15 桁の ID も取り出す', () => {
    assert.equal(extractRecordId('https://example.lightning.force.com/lightning/r/Topic/0TO000000000001/view'), '0TO000000000001');
  });

  it('クエリ文字列や関連リストのパスが付いていても ID を取り出す', () => {
    assert.equal(
      extractRecordId('https://example.lightning.force.com/lightning/r/Account/001000000000001AAA/related/Contacts/view?ws=1'),
      '001000000000001AAA',
    );
  });

  it('レコードページ以外の URL では undefined を返す', () => {
    assert.equal(extractRecordId('https://example.lightning.force.com/lightning/page/chatter'), undefined);
    assert.equal(extractRecordId('https://example.lightning.force.com/lightning/o/Account/list'), undefined);
    assert.equal(extractRecordId('https://example.my.salesforce.com/lightning/r/Account/001000000000001AAA/view'), undefined);
  });
});

describe('isSameRecordId', () => {
  it('15 桁と 18 桁の表記を同じレコードとみなす', () => {
    assert.equal(isSameRecordId('0F9000000000001', '0F9000000000001AAA'), true);
  });

  it('大文字と小文字を区別する', () => {
    assert.equal(isSameRecordId('0F900000000000a', '0F900000000000A'), false);
  });
});

describe('recordKind', () => {
  it('キープレフィックスからグループとトピックを判定する', () => {
    assert.equal(recordKind('0F9000000000001AAA'), 'group');
    assert.equal(recordKind('0TO000000000001'), 'topic');
  });

  it('グループとトピック以外は other を返す', () => {
    assert.equal(recordKind('001000000000001AAA'), 'other');
  });
});

describe('recordPageUrl', () => {
  it('ホスト名と ID からレコードページの URL を作る', () => {
    assert.equal(
      recordPageUrl('example.lightning.force.com', '0F9000000000001AAA'),
      'https://example.lightning.force.com/lightning/r/0F9000000000001AAA/view',
    );
  });
});

describe('feedSelectorForRecord', () => {
  it('15 桁でも 18 桁でも、ID の先頭 15 桁でフィードを選ぶ', () => {
    const expected = '.cuf-feed[class*="qe-subject-id-0F9000000000001"]';
    assert.equal(feedSelectorForRecord('0F9000000000001AAA'), expected);
    assert.equal(feedSelectorForRecord('0F9000000000001'), expected);
  });
});
