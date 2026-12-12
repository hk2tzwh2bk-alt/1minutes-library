# 1分ライブラリー

一行目で選んで、1分で読む。約500字の短いお話を集めた、ビルド不要の静的サイトです。

- `stories/*.md` が原稿、`node scripts/build.mjs` で検証して `stories.json` を書き出します。
- 各話の発想の種は `scripts/seed.mjs`（普通名詞のシード）で引いています。
- 新作の追加手順は [GENERATING.md](GENERATING.md)。
- ローカル確認: `python3 -m http.server` して http://localhost:8000/
