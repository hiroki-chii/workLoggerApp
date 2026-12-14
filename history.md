## 2026-12-14 20:12
- アプリ「ゆとリズム」をバージョン `2.2.1`（MSIX `2.2.1.0`）へ更新し、Microsoft Store へ更新申請を提出。
  - バージョン更新：`package.json`, `package-lock.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `src-tauri/tauri.conf.json` を `2.2.1` に、`src-tauri/msix/AppxManifest.xml` を `2.2.1.0`（`YutorhythmStartup` 宣言維持）に更新。
  - テスト：Rust 単体テスト 22件（通常権限環境で個別実行したレジストリテスト `toggles_only_this_executable_in_an_isolated_key` 1件とその他 21件）および JavaScript 単体テスト 15件すべてに合格。
  - ビルド：`npm run build` でリリース実行ファイル（`src-tauri/target/release/workloggerapp.exe`、SHA256: `62FC37E7BB6A9F4AC54EB4B454A05650FEB6C6EA75CF4EAFC291E304FFC5BC2A`）および NSIS インストーラー（`src-tauri/target/release/bundle/nsis/ゆとリズム_2.2.1_x64-setup.exe`）を生成。
  - MSIX 作成・検証：`makepri.exe` / `makeappx.exe` で `src-tauri/target/store-update-2.2.1/yutorhythm-2.2.1.0-x64.msix`（5,208,298 bytes）を作成し、再展開して `AppxManifest.xml`（`2.2.1.0`・`YutorhythmStartup`）および `workloggerapp.exe`・`monitor.ps1` の SHA256 ハッシュ一致を確認。
  - ストア申請：Microsoft Partner Center にて Submission 4（`2.2.0.0`）の公開済みを確認後、Submission 5（ID: `1152921505702704521`）を作成し、`yutorhythm-2.2.1.0-x64.msix` のアップロード（旧 `2.2.0.0` は置換削除）および日本語リスティング「このバージョンの新機能」更新後、`Submit for certification` を実行（ステータス：`Update in certification` / `Pre-processing` 進行中）。

## 2026-12-14 19:49
- `npm run build` を実行し、非アクティブ時のミニ画面非表示不具合修正を反映したポータブル版（`src-tauri/target/release/workloggerapp.exe`）および NSIS インストーラー版（`src-tauri/target/release/bundle/nsis/ゆとリズム_2.2.0_x64-setup.exe`）を再ビルド。
  - 更新日時：`2026-12-14 19:52:30`
  - SHA256（ポータブル版）：`74169D9079DCD2E75B3EF5225DEAC2AB3B7F6501E86D20188402E533A14432AB`
  - SHA256（インストーラー版）：`9B9BF58E292C6B26A7F7F22D8B382FB24BA4DD7444EB0625BAB303F0D77CE7CB`

## 2026-12-14 19:47
- ポータブル版およびインストール版への修正反映状況を確認し、ソース修正のみで再ビルド未実施（成果物は `2026-12-14 15:06〜15:07` のまま）である旨を回答。

## 2026-12-14 19:38
- メイン画面が非アクティブな状態で×ボタン等から閉じた際にミニ画面が隠れてしまう不具合を修正。
  - `src-tauri/src/application/window_lifecycle.rs` の `WindowEvent::Focused(true)` ハンドラで、メイン画面が表示中かつ最小化されていない場合のみ `hide_mini` を実行するよう `should_hide_mini_on_main_focus` による判定とユニットテストを追加。
  - テスト：Rust テスト 22件（新規 1件含む、うちレジストリテスト `toggles_only_this_executable_in_an_isolated_key` 1件は通常権限環境で実行確認）および JavaScript テスト 15件すべてに合格。

## 2026-12-14 19:18
- メイン画面が非アクティブな状態で×ボタンから閉じた際にミニ画面が表示されない原因を調査。
  - `src-tauri/src/application/window_lifecycle.rs` および Tauri 2（`tao` / `wry` / `tauri-runtime-wry`）の Windows 向けフォーカスイベント処理を確認し、`CloseRequested`（同期実行）によるメイン非表示・ミニ画面表示の直後に、クリック起因で非同期配送される `WindowEvent::Focused(true)` が到達し、表示状態を確認せず無条件で `hide_mini` を呼んでいることが原因と特定。

## 2026-12-14 15:20
- アプリ「ゆとリズム」をバージョン `2.2.0`（MSIX `2.2.0.0`）へ更新し、Microsoft Store へ更新申請を提出。
  - バージョン更新：`package.json`, `package-lock.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `src-tauri/tauri.conf.json` を `2.2.0` に、`src-tauri/msix/AppxManifest.xml` を `2.2.0.0`（`YutorhythmStartup` 宣言維持）に更新。
  - テスト：`npm test` の JavaScript テスト 15件および Rust テスト 21件すべてに合格（うちレジストリテスト `toggles_only_this_executable_in_an_isolated_key` は通常権限環境で実行確認）。
  - ビルド：`npm run build` でリリース実行ファイル（`src-tauri/target/release/workloggerapp.exe`）および NSIS インストーラー（`src-tauri/target/release/bundle/nsis/ゆとリズム_2.2.0_x64-setup.exe`）を生成。
  - MSIX 作成・検証：`makepri.exe` / `makeappx.exe` で `src-tauri/target/store-update-2.2.0/yutorhythm-2.2.0.0-x64.msix` を作成し、再展開して `AppxManifest.xml`（`2.2.0.0`・`YutorhythmStartup`）および `workloggerapp.exe`・`monitor.ps1` の SHA256 ハッシュ一致を確認。
  - ストア申請：Microsoft Partner Center にて Submission 4（ID: `1152921505702700531`）を作成し、`yutorhythm-2.2.0.0-x64.msix` のアップロード（旧 `2.1.0.0` は置換削除）および日本語リスティング「このバージョンの新機能」更新後、`Submit for certification` を実行（ステータス：`Update in certification` / `Pre-processing` 進行中）。

## 2026-12-12 10:49
- 折れ線グラフの凡例をダブルクリックすると、その項目だけを表示するように変更。同じ項目を再度ダブルクリックすると全表示に戻り、単クリックでは従来どおり個別に表示を切り替えられる。
- JavaScriptのテスト10件に合格。Tauriポータブル版の実行ファイルを再ビルドし、通常の配置先に反映してハッシュ値を照合。

## 2026-12-12 10:05
- メイン画面のダッシュボードに折れ線グラフを追加。円グラフ・折れ線グラフ・リストを切り替えて、ウィンドウ別・アプリ別の作業時間を確認できるようにした。
  - 選択期間が1日なら時間別、2〜366日なら日別、367日以上なら月別に、端末の現地時刻で集計。
  - グラフにマウスを合わせると作業時間を秒単位で表示。凡例のクリックで各項目の表示・非表示を切り替えられるようにした。
  - ウィンドウ名の置換ルールと「その他」の集計は円グラフ・リストと共通化。記録のない時間帯は0分とし、未来の時間帯には線を描かないようにした。
- Tauri版のポータブル実行ファイル `src-tauri/target/release/workloggerapp.exe` を再ビルド。
  - 5,730件のテスト記録を使い、実機で時間別・日別の表示、集計単位の切り替え、ライト・ダーク両モードの動作を確認。
  - `npm test` で全27件（Rust 19件、JavaScript 8件）のテストに合格。

## 2026-09-20 13:00
- 今回の変更箇所（ミニ画面アニメーション有効化）の概要と技術的修正点を簡潔に整理してユーザーへ提示。

## 2026-09-20 12:54
- ミニ画面アニメーション有効化および軽量化リファクタリングの変更内容を GitHub へコミット＆プッシュ（コミットメッセージ: 「ミニ画面のアニメーション有効化およびパフォーマンス軽量化リファクタリング」）。

## 2026-09-20 12:39
- ミニ画面アニメーション有効化の修正を反映したEXEファイル（インストーラーおよびポータブル版）の再ビルドを完了。
  - 成果物：`dist-pulse/ゆとリズム Setup 1.0.0.exe`（NSISインストーラー版）
  - 成果物：`dist-pulse/ゆとリズム 1.0.0.exe`（ポータブル版）
  - `npm run build` を実行し、フロントエンドバンドル生成および electron-builder によるパッケージングが正常完了したことを確認。

## 2026-09-20 12:34
- ミニ画面アニメーション有効化に伴う変更対象ファイル一覧の共有。
  - 対象ファイル：`electron-core/main.js`, `frontend/src/App.css`, `frontend/src/App.jsx` および再ビルド成果物 `frontend/dist/`。

## 2026-09-20 12:24
- ミニ画面のアニメーションが動かない不具合を修正し、常時有効化。
  - 原因1：`electron-core/main.js` でミニ画面 (`miniWindow`) に `backgroundThrottling: false` が指定されておらず、他アプリ操作中（非アクティブ時）にChromiumのスロットリングによってアニメーションが停止していた。
  - 原因2：`frontend/src/App.css` の `@media (prefers-reduced-motion: reduce)` により、OSのアクセシビリティ設定（アニメーション効果オフ）等でペットアニメーションが強制停止されていた。
  - 原因3：`frontend/src/App.css` の `.app-hidden` 指定により、ミニ画面でも意図せずアニメーション一時停止（`paused`）が適用されていた。
  - 対策：`electron-core/main.js` の `createMiniWindow` に `backgroundThrottling: false` を設定。
  - 対策：`frontend/src/App.css` から `prefers-reduced-motion` による強制停止を削除し、`.mini-window-container` 配下のペットアニメーションが常時再生（`running !important`）されるよう保証。
  - 対策：`frontend/src/App.jsx` でミニ画面起動時に `mini-mode` クラスを付与し、非アクティブ・非表示判定（`app-hidden`）から除外。
  - 対策：フロントエンドの再ビルド（`npm run build:frontend`）を実施し、dist成果物を更新。

## 2026-06-28 12:12
- 開発起動スクリプトの接続待ち（IPv6/IPv4競合）によるフリーズ問題を修正。
  - 原因：Vite開発サーバーがデフォルトでIPv6の `[::1]:5173` のみで起動していたのに対し、`package.json` 内の `wait-on` が IPv4 の `localhost` (127.0.0.1) を見に行っていたため、Electronの自動起動プロセスが接続待ち（wait-on）で無限に待機し、サーバー (`server.js`) も起動していなかった。
  - 対策：`frontend/vite.config.ts` に `server: { host: '127.0.0.1', port: 5173 }` を指定してIPv4で強制リスンするように変更。
  - 対策：`package.json` の `dev` スクリプト内の `wait-on` 対象URLを `http://127.0.0.1:5173` に変更して同期を確実に完了するように修正。

## 2026-06-28 11:38
- critical時のアラートのON/OFFを環境設定から切り替えられるように変更。
  - `frontend/src/App.jsx` の環境設定タブ内に「限界状態（Critical）時のアラート通知」の設定セクションを追加。
  - `lucide-react` から `Bell` アイコンをインポートし、通知設定の表示に使用。
  - 設定のON/OFFが `enable_fatigue_alert` 設定値と連動し、即座に保存・同期されるように実装。

## 2026-05-29 09:55
- Windowsアップデート後の起動直後クラッシュ不具合への暫定対策を適用。
  - 原因：Windowsアップデートに伴うGPUドライバやサンドボックスセキュリティとChromiumの競合。
  - 対策：`electron-core/main.js` のアプリ初期化部分に `app.commandLine.appendSwitch('disable-gpu')` および `app.commandLine.appendSwitch('no-sandbox')` を追加。これにより、起動時に強制終了する問題を回避。

## 2026-05-21 14:58
- `/rebuild-overwrite` ワークフローを実行。既存の `dist-pulse` ディレクトリの成果物をクリアし、`npm run build` を実行してインストーラー（nsis / portable）の上書き再ビルドを完了。

## 2026-05-21 11:33
- `/rebuild-overwrite` ワークフローを実行。メイン画面とミニ画面のリアルタイム同期ズレ修正を適用したインストーラー（nsis / portable）の上書き再ビルドを完了。

## 2026-05-21 11:29
- 同期ズレ修正の変更内容を GitHub へコミット＆プッシュ（コミットメッセージ: 「メイン画面とミニ画面（ウィジェット）間の即時同期機能の実装（IPCイベント駆動による状態同期）」）。

## 2026-05-21 11:26
- メイン画面とミニ画面（ウィジェット）間の表示同期ズレを修正。
  - `electron-core/main.js` に `window-event:notify` IPCイベントを受信してアクティブな全ウィンドウ（メイン・ミニ）へブロードキャストする仕組みを追加。
  - `frontend/src/utils/helpers.js` に `sendIpc` ヘルパー関数を追加。
  - `frontend/src/App.jsx` で、ポモドーロ制御、記録トグル、設定保存、ウィンドウルール変更、ログリセットなどの状態変更を伴うアクション実行時に同期通知を送信。また、各ウィンドウがその通知を受け取った瞬間に `fetchData()` を呼び出すイベント駆動型の同期を実装し、ポーリングによる最大10秒の表示遅延を解消。

## 2026-05-21 10:37
- `/rebuild-overwrite` ワークフローを実行。既存の `dist-pulse` ディレクトリのファイルを一旦クリアし、`npm run build` を実行してインストーラー（nsis / portable）のクリーン＆上書きビルドを完了。

## 2026-05-21 10:33
- 新バージョンとしてバージョンを上げてからビルド（パッケージング）を行うためのワークフロー/プロンプト案を作成し、ユーザーに提案。

## 2026-05-21 10:30
- `rebuild.md` ワークフローの修正指示に対し、セキュリティ保護により `.gemini` ディレクトリ以下の直接編集が制限されているため、元の成果物に上書きする形で再ビルドを行う記述への修正案をユーザーに提示。

## 2026-05-21 10:14
- 前回のミニ画面修正内容を GitHub へコミット＆プッシュ（コミットメッセージ: 「ミニ画面が表示されなくなる不具合の修正（画面外座標の自動フォールバックおよびパッケージ環境でのロード処理改善）」）。

## 2026-05-21 10:05
- ミニ画面が表示されなくなる不具合を修正。
  - `electron-core/main.js` の `createMiniWindow` 内で、データベースから読み込んだ座標 `(x, y)` が、マルチモニター切断などにより画面外にはみ出ていないかを検証するガードロジックを追加。画面外の場合は初期位置（プライマリ画面の右下）へ自動フォールバックするよう修正。
  - 本番パッケージ環境において、`file://` プロトコル経由でクエリパラメータ（`?mini=true`）付きのローカルファイルを確実に読み込むため、`loadURL` の代わりに Electron 推奨の `loadFile` メソッドを使用し、`query` オプションでパラメータを渡すように修正。
  - `createWindow` においても同様に `loadFile` を使用するよう統一。

## 2026-05-18 20:05
- 「作業履歴」内の表示件数上限を100件から1000件に増加。
- 「作業履歴」タブにおける期間設定UIを廃止し、常に最新の履歴を表示するように変更。
- `backend/server.js` および `frontend/src/App.jsx` を更新。
- 最新の修正を反映した exe ファイル（`dist-pulse/ゆとリズム Setup 1.0.0.exe`）の再ビルドを完了。

## 2026-05-18 19:50
- CSV出力（履歴CSV、タイムテーブルCSV）の際に、表示名変更ルール（`window_rules`）が適用されているウィンドウタイトルを変更後の表示名で出力するように修正。
- `backend/server.js` を更新。

## 2026-05-16 11:47
- エクスポートモーダルから「すべての履歴を出力」「すべてのタイムテーブルを出力」の項目を削除。
- 期間指定によるエクスポートに一本化し、UIを簡素化。
- `App.jsx` を更新。

## 2026-05-16 11:40
- タイムテーブルと同じグリッド形式でCSV出力できる機能を追加。
- バックエンドに `/api/export/timetable` エンドポイントを新設。
- フロントエンドのエクスポートモーダルに「タイムテーブルCSV」ボタンを追加し、期間指定出力と全期間出力の両方に対応。
- `server.js` および `App.jsx` を更新。

## 2026-05-14 13:51
- メイン画面左上のロゴとアプリ名（ゆとリズム）を左寄せに変更。
- サイドバーが折りたたまれている時は、トグルボタンが中央に配置されるように調整。
- GitHub へのプッシュを完了（コミットメッセージ: 「メイン画面左上のロゴとアプリ名を左寄せに変更」）。
- 最新の修正を反映した exe ファイル（`dist-pulse/ゆとリズム Setup 1.0.0.exe`）の再ビルドを完了。




## 2026-05-14 10:00
- サーバー接続エラー時のメッセージを、技術的な内容からユーザーに待機を促す柔らかい表現（「サーバーを準備しています。そのまま少々お待ちください...」）に変更。
- `specification.md` を最新のアプリ名（ゆとリズム）、デザインテーマ、スライディングウィンドウ設定機能に合わせて全面的に更新。
- `README.md` を最新のアプリ名（ゆとリズム）、デザインコンセプト、新機能（スライディングウィンドウ設定）に合わせて更新。
- GitHub へのプッシュを完了（コミットメッセージ: 「サーバー接続エラーメッセージの改善、および仕様書・READMEの最新化」）。
- 最新の修正内容を反映したexeファイルを再ビルド（`dist-pulse/ゆとリズム Setup 1.0.0.exe`）を完了。

## 2026-05-13 00:30
- アプリ名を「WorkPulse」から「ゆとリズム」に変更。
- デザインテーマを「ゆとり」と「リズム」をテーマにしたバイオレット＆ティール系に刷新。
- ロゴアイコンを新しく提供されたオリジナルのSVGデザイン（円形背景、リズム波線、ドットアクセント）に刷新。
- 「CSV出力」ボタンの色を、メインテーマに馴染むアクセントカラー（ティール系）に変更。
- アプリのアイコン画像（`favicon.svg` および `assets/icon.png`）を新しいロゴデザインに更新。
- `package.json` の `productName` を「ゆとリズム」に変更し、ビルド後のファイル名を統一。
- exeファイルを再ビルド（`dist-pulse/ゆとリズム Setup 1.0.0.exe`）を完了。
- `App.jsx`, `App.css`, `index.html`, `server.js` を更新。
- ハードコードされていた色設定を可能な限りCSS変数（`var(--primary)`等）に置き換え、メンテナンス性を向上。
