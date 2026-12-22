# ハゲっち

## 概要
毎日の薬の飲み忘れを防ぐ、育成ゲーム風の iOS アプリ。飲んだら髪が1本増え、忘れると3本抜ける。
思いついたアプリを小さく作って出し、伸びたものに手を加える取り組みの1本目。

## 技術スタック
- Expo(React Native + TypeScript)、iOS のみ
- 確認は Expo Go → TestFlight、配布は EAS Build / Submit
- 記録は端末の中だけに保存する(サーバー・ログインなし)
- キャラは2D(SVG)。太い線とベタ塗りのゆるい絵にする。3Dは使わない(2026-12-23 本人が決定)。案は `design/characters.png`、元は `design/characters.py`
- 既存の育成ゲームのキャラに似せず、オリジナルで描く。ストアの説明にも他社の商品名を書かない

## 育成の仕様
決定(2026-12-23 本人)
- キャラは「B カプセル」。髪は続けるほど増え、365本で超ぼさぼさになる
- 節目で変化する: 30本=寝ぐせ、100本=鳥が巣を作る
- 進化後は金髪と王冠の方向。細かい飾りは Claude が考えてよい
- 絵は `design/growth.png`、元は `design/growth.py`(20本までは1本ずつ、それより多いと毛束のかたまりで描く)

案(本人の確認待ち)
- 200本=ひながかえる
- 365本で進化し、2周目はまた1本から。進化は忘れても戻らない
- 進化の条件は「365日連続」ではなく「髪が365本になったとき」

## 構成
- `App.tsx` 状態の読み書きとタブの切り替え。画面は `src/screens/`(そだてる・カレンダー・設定)、下のタブは `src/TabBar.tsx`
- そだてるタブのタイトルを長押しすると隠しメニュー
- `src/game.ts` 育成のルール(増える・抜ける・進化)。純粋な関数だけ。テストは `src/game.test.ts`
- `src/Character.tsx` キャラの SVG(`design/*.py` を移したもの)
- `src/storage.ts` 端末への保存(AsyncStorage)、`src/reminders.ts` 通知の時刻と予約の一覧を決めるルール(テストは `src/reminders.test.ts`)、`src/reschedule.ts` 予約し直す手順(テストあり)、`src/notify.ts` expo-notifications とのつなぎ、`src/DebugMenu.tsx` 隠しメニュー、`src/theme.ts` 画面の色
- タブは Expo Router を使わず自前(画面が3つだけなので)。増えてきたら Expo Router に移す
- Expo SDK 58。Expo の API は版ごとに変わるので、記憶でなく `node_modules` の型か https://docs.expo.dev/versions/v58.0.0/ を見る
- 部品の追加は `npx expo install <名前>`(Expo Go に入っているものだけ使う)

## コマンド
PATH に `~/.local/bin` を入れてから使う。
- `npx expo start` 開発サーバー(iPhone の Expo Go で QR を読む)
- `npm test` 育成ルールのテスト
- `npm run typecheck` 型チェック
- `npx expo-doctor` 設定の確認

## ルール
- 本名の名字・勤務先の社内情報を入れない
- main に直接 push しない(ブランチ → PR → 本人がマージ)
- レビューは `~/.claude/agents/` の reviewer-* を使い、important だけ直す
- public なので秘密情報(API キー、.p8 など)を入れない
- 薬の効果をうたわない。特定の薬の名前を出さない。髪の増減はゲームの演出だと書く

## 今の状態
2026-12-23 最小の試作ができた(`prototype` ブランチ)。飲んだボタン、髪の増減、進化、毎日の通知、隠しメニュー。
同日、本人の希望でタブ切り替え(そだてる・カレンダー・設定)とカレンダー(飲んだ日・忘れた日、連続日数)を追加。
同日、通知を1日3回まで(例: 10時に忘れたら12時にも)にした。iPhone の通知は飲んだかを見て鳴り分けられないので、2週間先まで日付ごとに予約し、飲んだらその日の残りを外す。アプリを開くたびに予約を延ばす。
- 本人は「iPhone のアラームと同じ鳴り方」(マナーモードでも鳴る・止めるまで鳴る)も望んでいる。iOS 26 の AlarmKit なら可能だが Expo Go では動かず開発ビルドが要るので、TestFlight に進むときに足す案で本人の返事待ち
Node は `~/.local/bin/node`(WSL 用)。`/mnt/c` の Windows 版 npm は使わない。

## 次にやること
1. 本人が iPhone の Expo Go で触って指摘する。母艦の WSL は mirrored ネットワーク
2. 名前(ハゲっちのままか)と広告を入れるかを本人が決める
3. 指摘を直したら TestFlight(Apple Developer Program の登録が必要)
