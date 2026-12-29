# ききちょこ (sake-recorder)

> ラベルを撮るだけで、日本酒・ワイン・ウイスキー・ジンなどを記録できます

飲んだお酒を、ラベルの写真から記録するスマホ向けのWebアプリ(PWA)です。銘柄はAIが読み取るので、あとは星とひとことを添えるだけ。
Next.js + Supabase + Gemini API。

<p align="center">
  <img src="docs/hero.png" alt="ききちょこの画面。左から、産地のマップ、ラベルの読み取り中、写真が並ぶカード一覧" width="860">
</p>

<p align="center">
  <img src="docs/screenshot-result.png" alt="読み取った銘柄に星5とコメントを付ける画面" width="240">
  <img src="docs/screenshot-calendar.png" alt="飲んだ日にボトルの写真が並ぶカレンダー画面" width="240">
  <img src="docs/screenshot-recommend.png" alt="記録をもとにAIが次の一本をすすめる画面" width="240">
</p>

<p align="center"><sub>画面の銘柄・記録は撮影用のサンプルです。地図 © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></sub></p>

## 機能

- **撮って記録**: ラベルを撮るとGeminiが銘柄・種類・産地などを読み取る。星5段階の評価とコメントを付けて保存。読み取れなくても写真だけで記録でき、銘柄はあとから入れられる
- **カード / カレンダー / マップ表示**: マップは「飲んだ場所」と「産地」を切り替え
- **絞り込みと並べ替え**: お酒の種類、評価、日付、名前、キーワード検索
- **おすすめ**: 記録をもとに毎週金曜17時台(日本時間)に作成し、プッシュ通知。画面から今すぐ作ることも可能

## アーキテクチャ

<p align="center">
  <img src="docs/architecture.svg" alt="アーキテクチャ図。スマホのアプリ(Next.js)がSupabaseを直接読み書きする。ラベル写真はVercel上のAPIを通じてGemini APIに送り、銘柄を読み取る。Vercel Cronが毎週金曜におすすめの作成を起動し、アプリへ通知する。地図はOpenStreetMapを表示する。" width="860">
</p>

実線は基本の構成、点線は任意の機能を表します。

- **アプリ**: ブラウザからSupabaseを直接読み書きします。行ごとのアクセス制限(RLS)により、見られるのは本人の記録だけです。
- **銘柄の読み取り**: 端末で縮小した写真をAPIがGeminiに送り、結果を入力欄に返します。確認してからアプリが保存します。
- **おすすめ**: APIが記録をまとめてGeminiに渡し、選ばれたお酒をSupabaseに保存します。飲んだことのある銘柄は除きます。
- **週次の通知(任意)**: Vercel Cronが毎週金曜におすすめを作り、Web Pushで端末に知らせます。

## セットアップ

Node.js 22以上が必要です。

### 1. Supabase

1. [Supabase](https://supabase.com/dashboard)でプロジェクトを作る
2. SQL Editorで `supabase/migrations/20261230000000_sake_init.sql` の中身を実行する
   テーブルなどの名前はすべて `sake` で始まるので、ほかのアプリと同じプロジェクトにも入れられます(ログインのアカウントは共通になります)
3. Project Settings > API Keys で、URL、publishable key、secret key を控える

### 2. Gemini

[Google AI Studio](https://aistudio.google.com/apikey)でAPIキーを作ります。利用量に応じて料金がかかることがあります。

### 3. 手元で動かす

```bash
npm install
cp .env.example .env.local   # 値を埋める
npm run dev
```

http://localhost:3000 を開き、`ALLOWED_EMAILS` に入れたメールアドレスで新規登録(登録済みならログイン)します。

`ALLOWED_EMAILS` に載っていない人は、登録できても写真の読み取りとおすすめは使えません。自分の登録が済んだら、Supabaseの Authentication の設定で新規登録を止めておくと安心です。

### 4. 公開する (Vercel)

1. このリポジトリをVercelにインポートし、`.env.example` にある環境変数をすべて登録する
2. デプロイ後、Supabaseの Authentication > URL Configuration の Site URL を公開先のURLにし(ほかのアプリと共用している場合はそのまま)、Redirect URLs に `https://公開先/login` を加える
3. スマホで開き、「ホーム画面に追加」する

週次のおすすめは `vercel.json` のcron(UTC表記)で動きます。通知は、ホーム画面に追加したアプリの「設定」から有効にします。

## 開発

```bash
npm test            # 単体テスト
npm run typecheck
npm run lint
```

| 場所 | 内容 |
| --- | --- |
| `src/lib/gemini.ts` | 銘柄の読み取りとおすすめの指示文・出力形式 |
| `src/components/LogsProvider.tsx` | 記録の読み込みと保存 |
| `src/app/api/` | 読み取り、おすすめ、週次処理のAPI |
| `supabase/migrations/` | テーブルとアクセス制限(本人の記録だけ読み書き可) |

Geminiのモデルは `GEMINI_MODEL` で変更できます。
