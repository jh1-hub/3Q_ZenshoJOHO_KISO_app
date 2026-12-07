import { allTerms, allTermsMap, quizCategories } from "../data/quizData";
import { Question, QuestionType } from "../types";

interface TermMeta {
  catId: string;
  subId: string;
  subTerms: string[];
  catTerms: string[];
}

// 各用語が属する大単元・小単元メタデータを構築
const termMetaMap: Record<string, TermMeta> = {};
quizCategories.forEach((cat) => {
  const catTerms = cat.subcategories.flatMap((sub) => sub.terms.map((t) => t.name));
  cat.subcategories.forEach((sub) => {
    const subTerms = sub.terms.map((t) => t.name);
    sub.terms.forEach((term) => {
      termMetaMap[term.name] = {
        catId: cat.id,
        subId: sub.id,
        subTerms,
        catTerms,
      };
    });
  });
});

/**
 * 関連性の高い単位・同ジャンル・混同しやすい用語の優先グループ
 * （上位のグループほど強く関連付けられる。実在する用語のみを保持する）
 */
const RAW_SEMANTIC_GROUPS: string[][] = [
  // --- 最優先：単位系（同じ単位グループから確実に選択肢を並べる） ---
  ['KB', 'MB', 'GB', 'TB', 'PB'],
  ['ms', 'μs', 'ns', 'ps', 'fs'],
  ['dpi', 'ppi', 'ドット', '画素', '解像度'],
  ['ビット', 'バイト', 'KB', 'MB', 'GB', 'TB', 'PB'],

  // --- 第1章 企業活動と情報処理 ---
  // 1-a 情報処理の重要性
  ['仮想現実（VR）', '拡張現実（AR）', '複合現実（MR）'],
  ['インターネットバンキング', 'オンラインショッピング', '電子発注システム（EOS）', '電子商取引（EC）'],
  ['機械学習', '人工知能（AI）', 'データマイニング', 'ビッグデータ'],
  ['データベース', 'ビッグデータ', 'データマイニング', 'サーバ', 'クラウドコンピューティング'],
  ['バーコード', '非接触型 IC', 'RFID', 'GPS'],
  ['データ', '情報', '情報処理', '情報システム', '情報通信技術（ICT）', '高度情報通信社会'],
  ['IoT', 'SNS', 'クラウドコンピューティング', 'スマートデバイス', '情報通信技術（ICT）'],

  // 1-b コミュニケーションと情報デザイン
  ['可読性', '視認性', '判読性', 'フォント', 'ポイント'],
  ['ユニバーサルデザイン', 'ユーザビリティ', 'アクセシビリティ', 'ユーザインタフェース', 'ピクトグラム', 'メディアの特性'],
  ['色相', '明度', '彩度', '色彩', '色相環', '補色'],
  ['光の三原色', '色の三原色', '色相', '明度', '彩度', '補色'],

  // 1-c 情報モラル
  ['オプトイン', 'オプトアウト', '個人情報保護法', '個人識別符号', 'プライバシー', '肖像権'],
  ['フィッシング詐欺', 'ワンクリック詐欺', 'なりすまし', '有害サイト', '情報モラル'],
  ['ユーザ ID', 'パスワード', 'なりすまし', '不正アクセス禁止法', '認証', 'ワンタイムパスワード'],
  ['知的財産権', '著作権', '著作権法', 'クリエイティブ・コモンズ', '肖像権'],

  // --- 第2章 コンピュータシステムと情報通信ネットワーク ---
  // 2-a コンピュータシステムの概要
  ['五大装置', '入力装置', '制御装置', '記憶装置', '演算装置', '出力装置', '中央処理装置（CPU）'],
  ['主記憶装置', '補助記憶装置', '記憶装置', 'RAM', 'ROM', 'フラッシュメモリ'],
  ['HDD', 'SSD', '光学ドライブ', 'USB メモリ', 'SD メモリカード', 'フラッシュメモリ', '補助記憶装置'],
  ['RAM', 'ROM', 'VRAM', 'フラッシュメモリ', '主記憶装置', '集積回路（IC）'],
  ['デジタルカメラ', 'スマートデバイス', '解像度', 'ビデオボード', 'VRAM'],
  ['インタフェース', 'RFID', 'Bluetooth', 'HDMI', 'USB'],
  ['デジタル', 'アナログ', 'ビット', 'バイト', '2進数', '基数変換'],
  ['標本化', '量子化', '符号化', 'デジタル', 'アナログ'],
  ['オープンソースソフトウェア（OSS）', 'フリーウェア', 'シェアウェア', 'サイトライセンス', 'アプリケーションソフトウェア'],
  ['ソフトウェア', 'オペレーティングシステム（OS）', 'アプリケーションソフトウェア', 'デバイスドライバ', 'アイコン'],
  ['インストール', 'アンインストール', 'バグ', 'パッチ', 'アップデート', 'セキュリティパッチ', 'セキュリティホール', 'デバイスドライバ'],
  ['ファイル', 'ファイル名', 'テキストファイル', 'バイナリファイル', 'フォーマット', 'フォルダ', '拡張子'],

  // 2-b 情報通信ネットワークの仕組みと構成
  ['LAN', '無線 LAN', '有線 LAN', 'WAN', 'Wi-Fi', 'アクセスポイント'],
  ['情報通信ネットワーク', 'データ通信', 'アナログ回線', 'デジタル回線', '光ファイバ'],
  ['サーバ名', 'ドメイン名', 'IP アドレス', 'DNS', 'URL', 'Web サーバ'],
  ['Web ページ', 'ブラウザ', 'URL', 'Web サーバ', 'ハイパーリンク', 'HTML', 'WWW'],
  ['インターネット', 'WWW', 'プロバイダ', 'プロトコル', 'HTML'],
  ['電子メール', 'HTML メール', 'Web メール', 'メールサーバ', 'メールボックス', 'プロトコル'],

  // 2-c 情報通信ネットワークの活用
  ['コンテンツフィルタリング', 'ブラックリスト方式', 'ホワイトリスト方式', '有害サイト', '検索エンジン'],
  ['メーリングリスト', 'TO', 'CC', 'BCC', '添付ファイル', '電子メール'],
  ['アップロード', 'ダウンロード', '検索エンジン', '添付ファイル', 'ハイパーリンク'],
  ['圧縮', '解凍', '添付ファイル', 'フォーマット', 'バイナリファイル'],

  // 2-d 情報セキュリティの確保と法規
  ['マルウェア', 'コンピュータウイルス', 'スパイウェア', 'トロイの木馬', 'ワーム', 'ランサムウェア', 'アドウェア'],
  ['情報セキュリティ', '機密性', '完全性', '可用性', 'バックアップ'],
  ['サイバー攻撃', 'セキュリティホール', 'インシデント', '迷惑メール', 'スパムメール', 'マルウェア'],
  ['ウイルス対策ソフトウェア', 'パターンファイル', 'アップデート', 'セキュリティパッチ', 'バックアップ'],
  ['認証', 'ログイン', 'ログアウト', 'ワンタイムパスワード', 'アクセス権', 'パスワード', 'ユーザ ID'],
  ['暗号化', '復号', '暗号文', '機密性', '情報セキュリティ'],

  // --- 第3章 情報の集計と分析 ---
  // 3-a ビジネスと統計
  ['量的データ', '質的データ', '尺度水準', '統計分析'],
  ['全数調査', '標本調査', '母集団', '標本', '標本誤差'],
  ['外れ値', '欠損値', '標本誤差', '代表値', '偏差'],
  ['代表値', '偏差', '分散', '標準偏差', '外れ値'],
  ['度数分布表', 'ヒストグラム', '箱ひげ図', '散布図', '相関'],
  ['ABC 分析', 'パレート図', '時系列分析', '統計分析'],

  // 3-b 表・グラフの作成と情報の分析
  ['棒グラフ', '円グラフ', '折れ線グラフ', '複合グラフ', 'レーダーチャート', 'Ｚグラフ'],

  // 3-c 問題の発見と解決の方法
  ['順次構造', '選択構造', '繰り返し構造', 'アルゴリズム', '流れ図'],
  ['シミュレーション', 'モデル化', '動的モデル', '静的モデル', '確定的モデル', '確率的モデル', 'モンテカルロ法'],
  ['ロジカルシンキング', 'ロジックツリー', 'MECE', 'デシジョンテーブル', '特性要因図'],
  ['ガントチャート', 'SWOT 分析', 'PDCA', 'ブレーンストーミング', 'KJ 法', 'PPM 分析'],
  ['アルゴリズム', 'プログラム', 'プログラム言語', 'プログラミング', 'トレース', '流れ図'],
];

// 実際に quizData に存在する用語のみにフィルタリング
const SEMANTIC_GROUPS: string[][] = RAW_SEMANTIC_GROUPS
  .map((group) => group.filter((name) => Boolean(allTermsMap[name])))
  .filter((group) => group.length >= 2);

/**
 * どちらも意味として正解になり得るペア（同義語・上位下位の包含関係・機能重複）
 * 対立・対比関係（例：無線 LAN vs 有線 LAN、RAM vs ROM、テキストファイル vs バイナリファイル）はここに入れず、
 * 良質な誤答として維持する。
 */
const EXCLUSION_PAIRS: [string, string][] = [
  // ネットワーク・LAN系（上位概念・同義・重複）
  ['LAN', '無線 LAN'],
  ['LAN', '有線 LAN'],
  ['LAN', 'Wi-Fi'],
  ['無線 LAN', 'Wi-Fi'],
  ['情報通信ネットワーク', 'データ通信'],
  ['情報通信ネットワーク', 'インターネット'],
  ['情報通信ネットワーク', 'LAN'],
  ['情報通信ネットワーク', 'WAN'],

  // メール系（同義語・上位下位）
  ['迷惑メール', 'スパムメール'],
  ['電子メール', 'HTML メール'],
  ['電子メール', 'Web メール'],
  ['電子メール', 'メーリングリスト'],

  // セキュリティ・マルウェア・修正系（包含関係・重複）
  ['マルウェア', 'コンピュータウイルス'],
  ['マルウェア', 'スパイウェア'],
  ['マルウェア', 'トロイの木馬'],
  ['マルウェア', 'ワーム'],
  ['マルウェア', 'ランサムウェア'],
  ['マルウェア', 'アドウェア'],
  ['情報セキュリティ', '機密性'],
  ['情報セキュリティ', '完全性'],
  ['情報セキュリティ', '可用性'],
  ['バグ', 'セキュリティホール'],
  ['パッチ', 'セキュリティパッチ'],
  ['パッチ', 'アップデート'],
  ['セキュリティパッチ', 'アップデート'],
  ['パスワード', 'ワンタイムパスワード'],

  // ソフトウェア・ファイル系（包含関係）
  ['ソフトウェア', 'オペレーティングシステム（OS）'],
  ['ソフトウェア', 'アプリケーションソフトウェア'],
  ['ファイル', 'テキストファイル'],
  ['ファイル', 'バイナリファイル'],

  // ハードウェア・記憶装置系（包含関係・重複）
  ['ハードウェア', '五大装置'],
  ['五大装置', '入力装置'],
  ['五大装置', '制御装置'],
  ['五大装置', '記憶装置'],
  ['五大装置', '演算装置'],
  ['五大装置', '出力装置'],
  ['中央処理装置（CPU）', '制御装置'],
  ['中央処理装置（CPU）', '演算装置'],
  ['記憶装置', '主記憶装置'],
  ['記憶装置', '補助記憶装置'],
  ['記憶装置', 'RAM'],
  ['記憶装置', 'ROM'],
  ['主記憶装置', 'RAM'],
  ['補助記憶装置', 'HDD'],
  ['補助記憶装置', 'SSD'],
  ['補助記憶装置', '光学ドライブ'],
  ['補助記憶装置', 'USB メモリ'],
  ['補助記憶装置', 'SD メモリカード'],
  ['補助記憶装置', 'フラッシュメモリ'],

  // 企業活動・ICT・デザイン・権利・統計（包含関係・重複）
  ['電子商取引（EC）', 'オンラインショッピング'],
  ['人工知能（AI）', '機械学習'],
  ['非接触型 IC', 'RFID'],
  ['色彩', '色相'],
  ['色彩', '明度'],
  ['色彩', '彩度'],
  ['知的財産権', '著作権'],
  ['統計分析', 'ABC 分析'],
  ['統計分析', '時系列分析'],
];

const exclusionMap: Record<string, Set<string>> = {};
for (const [a, b] of EXCLUSION_PAIRS) {
  if (!allTermsMap[a] || !allTermsMap[b]) continue;
  if (!exclusionMap[a]) exclusionMap[a] = new Set();
  if (!exclusionMap[b]) exclusionMap[b] = new Set();
  exclusionMap[a].add(b);
  exclusionMap[b].add(a);
}

/**
 * 説明文の中で候補用語が別名・言い換え（「〇〇」とも呼ばれ 等）として明示されているかを判定する
 */
function isSynonymMentionedInDesc(description: string, candidate: string): boolean {
  const normalizedDesc = description.replace(/\s+/g, '');
  const normalizedCand = candidate.replace(/\s+/g, '');
  if (!normalizedCand) return false;
  return (
    normalizedDesc.includes(`「${normalizedCand}」とも`) ||
    normalizedDesc.includes(`別名${normalizedCand}`)
  );
}

// 特定の領域を示す接尾辞（同一単元外でも関連性を拾うが、同一単元内なら特に強力）
const STRONG_SUFFIXES = [
  '尺度', '単位', 'グラフ', 'チャート', '構造', 'モデル', '記憶装置', '装置',
  'メモリ', 'ファイル', 'メール', '回線', 'LAN', '詐欺', '調査', '誤差',
  '方式', '三原色', '現実', 'パスワード', 'パッチ', 'サーバ', 'ライセンス',
  '分析', '図', 'インタフェース', 'ドライブ', 'ボード'
];

const GENERIC_SUFFIXES = [
  '法', '性', '化', '値', '権', 'ウェア', 'ソフトウェア', 'データ', 'システム'
];

/**
 * 2つの用語名の語彙・単位・接尾辞の類似度スコアを算出する
 */
function getLexicalAffinity(termA: string, termB: string, sameCategory: boolean, sameSubcategory: boolean): number {
  let score = 0;

  // 短縮単位パターン（ms/ns等、KB/MB等、dpi/ppi等、bps系）
  const isTimeUnit = (s: string) => /^[mμnpf]?s$/.test(s);
  const isByteUnit = (s: string) => /^[KMGTPE]?B$/.test(s);
  const isDpiUnit = (s: string) => /^[dp]pi$/.test(s);
  const isBpsUnit = (s: string) => /bps$/i.test(s);

  if (isTimeUnit(termA) && isTimeUnit(termB)) return 1500;
  if (isByteUnit(termA) && isByteUnit(termB)) return 1500;
  if (isDpiUnit(termA) && isDpiUnit(termB)) return 1500;
  if (isBpsUnit(termA) && isBpsUnit(termB)) return 1500;

  // 強い領域接尾辞の一致（例: ○○尺度、○○分析、○○グラフ、○○装置 など）
  for (const suffix of STRONG_SUFFIXES) {
    if (termA.includes(suffix) && termB.includes(suffix)) {
      score = Math.max(score, sameCategory ? 450 : 250);
      break;
    }
  }

  // 汎用的な接尾辞の一致（同じ単元・大単元内で優先度を上げる）
  if (score === 0) {
    for (const suffix of GENERIC_SUFFIXES) {
      if (termA.endsWith(suffix) && termB.endsWith(suffix)) {
        if (sameSubcategory) score = Math.max(score, 300);
        else if (sameCategory) score = Math.max(score, 150);
        else score = Math.max(score, 40);
        break;
      }
    }
  }

  return score;
}

/**
 * ターゲット用語に対して、出題の誤答（ディストラクター）として質の高い順に用語を並べて返す
 * 重複・包含関係・別名に該当する用語は誤答候補から除外する
 */
function getRankedDistractors(
  term: string,
  relatedTerms: string[],
  fallbackTerms?: string[],
  questionDescription?: string
): string[] {
  const targetMeta = termMetaMap[term];
  const relatedSet = new Set(relatedTerms);
  const excludedSet = exclusionMap[term];

  // 候補となる全実在用語を収集（正解の用語自身および排他対象は除外）
  const candidateSet = new Set<string>();
  const addValid = (list?: string[]) => {
    if (!list) return;
    for (const item of list) {
      if (
        item !== term &&
        allTermsMap[item] &&
        !excludedSet?.has(item) &&
        !(questionDescription && isSynonymMentionedInDesc(questionDescription, item))
      ) {
        candidateSet.add(item);
      }
    }
  };

  if (targetMeta) {
    addValid(targetMeta.subTerms);
    addValid(targetMeta.catTerms);
  }
  addValid(relatedTerms);
  addValid(fallbackTerms);
  addValid(allTerms);

  // ターゲット用語が属するセマンティックグループを優先度順に抽出
  const matchingGroups = SEMANTIC_GROUPS.filter((g) => g.includes(term));

  const scored = Array.from(candidateSet).map((candidate) => {
    let score = 0;

    // 1. 明示的セマンティックグループ一致（最初にマッチした最も狭いグループを最優先）
    const groupIdx = matchingGroups.findIndex((g) => g.includes(candidate));
    if (groupIdx === 0) {
      score += 1200;
    } else if (groupIdx > 0) {
      score += 900 - Math.min(groupIdx * 50, 200);
    }

    // 2. 同じ小単元 / 同じ大単元の一致
    const candMeta = termMetaMap[candidate];
    const sameSubcategory = Boolean(targetMeta && candMeta && targetMeta.subId === candMeta.subId);
    const sameCategory = Boolean(targetMeta && candMeta && targetMeta.catId === candMeta.catId);

    if (sameSubcategory) {
      score += 450;
    } else if (sameCategory) {
      score += 160;
    } else if (relatedSet.has(candidate)) {
      score += 40;
    }

    // 3. 単位・接尾辞・語彙パターンの類似度（○○尺度、○○分析、ms/ns 等）
    score += getLexicalAffinity(term, candidate, sameCategory, sameSubcategory);

    // 4. 同ランク内での適度なランダム性
    score += Math.random() * 25;

    return { candidate, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.candidate);
}

/**
 * Generates a question from static data.
 * Prioritizes distractors from unit/semantic groups, lexical patterns, and the same subcategory/category,
 * while excluding overlapping/synonymous/inclusion pairs.
 */
export async function generateQuestion(
  term: string, 
  relatedTerms: string[], 
  fallbackTerms?: string[],
  forcedType?: QuestionType,
  optionCount: number = 5
): Promise<Question> {
  // 1/3 probability: Question is Term, Options are Descriptions (4 choices)
  // Or forced by parameter
  const isTermQuestion = forcedType ? forcedType === 'TERM_TO_DESC' : Math.random() < 0.33;

  // If options are descriptions, limit to 4 choices. Otherwise use the requested optionCount.
  const actualOptionCount = isTermQuestion ? Math.min(4, optionCount) : optionCount;

  const termData = allTermsMap[term];

  if (isTermQuestion && termData) {
    const patterns = termData.descriptions;
    const correctDescription = patterns[Math.floor(Math.random() * patterns.length)];
    const distractorPool = getRankedDistractors(term, relatedTerms, fallbackTerms, correctDescription);
    
    // 重複する説明文や未定義の説明文、正解用語の言い換えを含む説明文を避けつつ、上位の近接用語から誤答の説明文を取得
    const distractors: string[] = [];
    const usedDescriptions = new Set<string>([correctDescription]);

    for (const candidateTerm of distractorPool) {
      if (distractors.length >= actualOptionCount - 1) break;
      const tData = allTermsMap[candidateTerm];
      if (!tData || tData.descriptions.length === 0) continue;

      const shuffledDescs = [...tData.descriptions].sort(() => 0.5 - Math.random());
      const picked = shuffledDescs.find(
        (d) => !usedDescriptions.has(d) && !isSynonymMentionedInDesc(d, term)
      );
      if (picked) {
        usedDescriptions.add(picked);
        distractors.push(picked);
      }
    }

    const options = [correctDescription, ...distractors].sort(() => 0.5 - Math.random());

    return {
      term: term,
      description: `${term} の説明として最も適切なものはどれか。`,
      correctAnswer: correctDescription,
      options: options,
      type: 'TERM_TO_DESC',
      displayType: 'single'
    };
  }

  // Standard pattern: Question is Description, Options are Terms
  if (termData) {
    const patterns = termData.descriptions;
    const randomDescription = patterns[Math.floor(Math.random() * patterns.length)];
    const distractorPool = getRankedDistractors(term, relatedTerms, fallbackTerms, randomDescription);
    const otherOptions = distractorPool.slice(0, actualOptionCount - 1);
    const options = [term, ...otherOptions].sort(() => 0.5 - Math.random());
    
    return {
      term: term,
      description: randomDescription,
      correctAnswer: term,
      options: options,
      type: 'DESC_TO_TERM',
      displayType: 'single'
    };
  }

  const distractorPool = getRankedDistractors(term, relatedTerms, fallbackTerms);
  const otherOptions = distractorPool.slice(0, actualOptionCount - 1);
  const options = [term, ...otherOptions].sort(() => 0.5 - Math.random());

  // Fallback if no static description is found (should not happen with complete data)
  return {
    term: term,
    description: `${term}に関する説明文が見つかりませんでした。`,
    correctAnswer: term,
    options: options,
    type: 'DESC_TO_TERM',
    displayType: 'single'
  };
}
