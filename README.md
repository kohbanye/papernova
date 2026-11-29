# PaperNova

Stay ahead of research.

## 構成

| ディレクトリ     | 役割                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `apps/web`       | React・Vite・TypeScript。Tailwind CSS と shadcn/ui のコンポーネント追加用設定            |
| `apps/api`       | Hono API Worker。ビルドした Web を Workers Static Assets で配信し、D1 を `DB` にバインド |
| `apps/ingestion` | 論文収集用の独立した Worker のエントリーポイント                                         |
| `packages/db`    | Drizzle の SQLite スキーマと D1 マイグレーション                                         |

## ローカル開発

Node.js 24 と npm を使用します。

```bash
npm ci
npm run db:migrate:local
npm run dev
```

- Web は `http://localhost:5173`。Vite が `/api/*` を API Worker へ転送します。
- API は `http://localhost:8787/api/health` で疎通確認できます。同じポートから Web のビルド済みアセットも配信します。
- 収集 Worker は `npm run dev:ingestion` で起動します。ポートは `8788` です。

## arXiv の手動取り込み

別のターミナルで収集 Worker を起動します。

```bash
npm run dev:ingestion
```

Wrangler のローカルテスト用エンドポイントから scheduled ハンドラーを実行します。GitHub Actions や本番環境には Cron を設定していません。

```bash
curl --fail-with-body http://localhost:8788/__scheduled
curl --fail-with-body 'http://localhost:5173/api/feed/latest?limit=5'
```

Web の Latest に取り込んだ論文が表示されます。両 Worker とマイグレーションはリポジトリルートの `.wrangler/state` を共有します。

初版は arXiv の AI、機械学習、自然言語処理、Computer Vision、ロボティクスを対象に、公開日時順の先頭15件を取得します。再実行時は arXiv ID で論文を照合し、取得した版を個別に保存します。履歴のバックフィルと OpenAlex による補完は今後追加します。

## 検証

```bash
npm run lint
npm run format:check
npm run typecheck
npm run build
```

整形を適用するには `npm run format` を実行します。

GitHub Actions でも同じコマンドを実行します。Worker のビルドは Wrangler の dry run です。

## データベースと Cloudflare

`packages/db/src/schema.ts` にテーブルを追加後、`npm run db:generate` で SQL マイグレーションを生成し、`npm run db:migrate:local` でローカル D1 に適用します。API Worker の D1 ID はローカル用の仮値です。デプロイ環境には作成した D1 の ID を指定します。

Better Auth は依存関係に追加済みです。認証、推薦、Cloudflare リソースの作成と本番デプロイは今後の実装範囲です。
