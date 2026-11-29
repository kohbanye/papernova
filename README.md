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
npm run dev
```

- Web は `http://localhost:5173`。Vite が `/api/*` を API Worker へ転送します。
- API は `http://localhost:8787/api/health` で疎通確認できます。同じポートから Web のビルド済みアセットも配信します。
- 収集 Worker は `npm run dev:ingestion` で起動します。ポートは `8788` です。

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

Better Auth は依存関係に追加済みです。認証、テーブル定義、論文収集、推薦、Cloudflare リソースの作成と本番デプロイは今後の実装範囲です。
