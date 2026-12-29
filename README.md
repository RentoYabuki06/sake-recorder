# ききちょこ (sake-recorder)

飲んだお酒を、ラベルの写真から記録するWebアプリ(PWA)です。

- **撮って記録**: ラベルを撮るとGeminiが銘柄・種類・産地などを読み取る。星5段階の評価とコメントを付けて保存
- **カード / カレンダー / マップ表示**: マップは「飲んだ場所」と「産地」を切り替え
- **絞り込みと並べ替え**: お酒の種類、評価、日付、名前、キーワード検索
- **おすすめ**: 記録をもとに毎週金曜17時台(日本時間)に作成し、プッシュ通知。画面から今すぐ作ることも可能

構成: Next.js / Supabase(認証・DB・写真) / Gemini API / Leaflet + OpenStreetMap / Vercel(公開と週次実行)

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
