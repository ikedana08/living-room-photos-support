# Living Room Photos

NAS にためた写真や動画を、Apple TV でリビングの大画面に映すアプリです。
写真は撮影日の新しい順に、月ごとに並びます。NAS に写真を入れると、数秒後にはテレビに出てきます。

テレビで見るには、NAS に無料の **Living Room Photos サーバー** を入れます。作業は 10 分ほどです。

- [必要なもの](#必要なもの)
- [サーバーを入れる](#サーバーを入れる)
  - [UGREEN](#ugreenugos-pro) ／ [Synology](#synologydsm) ／ [QNAP](#qnapqts--quts-hero) ／ [そのほか（SSH）](#そのほかの-nasssh-で入れる)
- [Apple TV でつなぐ](#apple-tv-でつなぐ)
- [うまくいかないとき](#うまくいかないとき)
- [プライバシーポリシー](privacy.md)
- [お問い合わせ](#お問い合わせ)

---

## 必要なもの

- **Docker が使える NAS**：UGREEN（UGOS Pro）、Synology（DSM 7.2 以降の Container Manager）、QNAP（Container Station）など。Intel 系・ARM 系のどちらでも動きます。
- **Apple TV**（tvOS 18 以降）：NAS と同じ家のネットワークにつないでおきます。

サーバーは写真を**読むだけ**で、書き換えたり動かしたりしません。写真がインターネットに送られることもありません。

---

## サーバーを入れる

どの NAS でも、やることは同じです。

1. 下の欄に、写真・動画が入っている **NAS のフォルダの場所** を入れる（設定が自動でできあがります）
2. NAS の Docker アプリで「プロジェクト」（Compose）を新しく作る
3. できあがった設定を貼り付けて、起動する

<style>
#lrp-form { border: 1px solid #d0d7de; border-radius: 8px; padding: 16px 20px; margin: 16px 0 24px; }
#lrp-form fieldset { border: 0; padding: 0; margin: 0 0 16px; }
#lrp-form legend, #lrp-form .lrp-label { font-weight: 600; margin-bottom: 6px; display: block; }
#lrp-form label.lrp-choice { margin-right: 16px; white-space: nowrap; font-weight: normal; }
#lrp-form input[type=text] { font: inherit; padding: 6px 8px; border: 1px solid #8c959f; border-radius: 6px; width: 100%; max-width: 420px; box-sizing: border-box; }
#lrp-form input.lrp-folder { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
#lrp-form input.lrp-bad { border-color: #cf222e; background: #fff5f5; }
#lrp-form .lrp-row { display: flex; gap: 8px; margin-bottom: 6px; align-items: center; }
#lrp-form button:disabled { opacity: 0.5; cursor: not-allowed; }
#lrp-form button { white-space: nowrap; flex-shrink: 0; font: inherit; padding: 5px 12px; border: 1px solid #8c959f; border-radius: 6px; background: #f6f8fa; cursor: pointer; }
#lrp-form .lrp-hint { color: #57606a; font-size: 0.9em; margin: 4px 0 0; }
#lrp-form .lrp-buttons { display: flex; gap: 8px; margin: 8px 0 0; }
#lrp-form pre { margin: 8px 0 0; white-space: pre-wrap; word-break: break-all; }
#lrp-problems { color: #cf222e; white-space: pre-line; margin: 8px 0 0; }
</style>
<form id="lrp-form" hidden>
<fieldset>
<legend>NAS の種類</legend>
<label class="lrp-choice"><input type="radio" name="lrp-nas" value="ugreen" checked> UGREEN</label>
<label class="lrp-choice"><input type="radio" name="lrp-nas" value="synology"> Synology</label>
<label class="lrp-choice"><input type="radio" name="lrp-nas" value="qnap"> QNAP</label>
<label class="lrp-choice"><input type="radio" name="lrp-nas" value="other"> そのほか</label>
</fieldset>
<fieldset>
<legend>写真・動画のフォルダの場所</legend>
<div id="lrp-folders"></div>
<button type="button" id="lrp-add">＋ フォルダを追加</button>
<p class="lrp-hint lrp-nas-only" data-nas="ugreen">ファイルマネージャーでフォルダを右クリック →「プロパティ」で、<code>/volume1/…</code> の形の場所がわかります。</p>
<p class="lrp-hint lrp-nas-only" data-nas="synology" hidden>File Station でフォルダを右クリック →「プロパティ」の「場所」に、<code>/volume1/…</code> の形で表示されます。</p>
<p class="lrp-hint lrp-nas-only" data-nas="qnap" hidden>QNAP の共有フォルダは <code>/share/フォルダ名</code> です（例：<code>/share/Multimedia</code>）。</p>
<p class="lrp-hint lrp-nas-only" data-nas="other" hidden>NAS の中での、フォルダの場所（<code>/</code> から始まるパス）を入れます。</p>
<p class="lrp-hint">写真と動画が別のフォルダにあるときは「フォルダを追加」で両方入れます。いくつ入れても、テレビでは撮影日順の 1 つの一覧にまとまります。中のフォルダもすべて読み込みます。</p>
<p id="lrp-problems" hidden></p>
</fieldset>
<fieldset>
<label class="lrp-label" for="lrp-name">Apple TV に表示する名前（空欄なら NAS の名前）</label>
<input type="text" id="lrp-name" placeholder="例：わが家の NAS">
</fieldset>
<fieldset>
<label class="lrp-label" for="lrp-tz">タイムゾーン（このブラウザの設定を入れてあります）</label>
<input type="text" id="lrp-tz" spellcheck="false">
</fieldset>
<span class="lrp-label">できあがった設定（docker-compose.yml）</span>
<pre><code id="lrp-compose"></code></pre>
<div class="lrp-buttons"><button type="button" id="lrp-copy-compose">コピー</button><button type="button" id="lrp-download">ファイルでダウンロード</button></div>
<p class="lrp-hint">SSH で入れる場合は、代わりにこのコマンドを使えます。</p>
<pre><code id="lrp-run"></code></pre>
<div class="lrp-buttons"><button type="button" id="lrp-copy-run">コピー</button></div>
</form>
<script src="assets/composer.js"></script>

入力欄が表示されないときは、[docker-compose.yml](docker-compose.yml) をダウンロードし、`/volume1/Photos` の部分を自分のフォルダの場所に書き換えて使ってください。

- フォルダは**読むだけ**の設定（`:ro`）になっています。元の写真が書き換えられることはありません。
- `network_mode: host` は、Apple TV が NAS を自動で見つけるために必要です。

起動したら、パソコンのブラウザで `http://NASのIPアドレス:8760/api/v1/info` を開きます。
文字が表示され、`itemCount` の数が増えていけば動いています。
最初はすべての写真のサムネイルを作るので、枚数によっては数時間かかります。読み込みの途中でも、テレビで見始められます。

### UGREEN（UGOS Pro）

1. **写真フォルダの場所を調べる**
   ファイルマネージャーで写真が入っている共有フォルダを右クリック →「プロパティ」。
   場所が `/volume1/…` の形で表示されるので、[上の欄](#サーバーを入れる)に入れます。
2. **Docker アプリを入れる**
   入っていなければ「App Center」から「Docker」を入れます。
3. **プロジェクトを作る**
   Docker →「プロジェクト」→「作成」。
   - プロジェクト名：`living-room-photos`
   - 保存先：どこでもかまいません（例：`/volume1/docker/living-room-photos`）
   - 「Compose 設定」に、上でできあがった設定を貼り付けます。
4. 「今すぐデプロイ」（または「作成」→「起動」）を押します。

### Synology（DSM）

1. **写真フォルダの場所を調べる**
   File Station で写真の共有フォルダを右クリック →「プロパティ」。「場所」に `/volume1/…` と表示されるので、[上の欄](#サーバーを入れる)に入れます。
2. **Container Manager を入れる**
   入っていなければ「パッケージセンター」から入れます。
3. **プロジェクトを作る**
   Container Manager →「プロジェクト」→「作成」。
   - プロジェクト名：`living-room-photos`
   - パス：プロジェクト用のフォルダを選びます（例：`/docker/living-room-photos`。なければ File Station で作っておきます）
   - ソース：「docker-compose.yml を作成」を選び、上でできあがった設定を貼り付けます。（「docker-compose.yml をアップロード」を選んで、ダウンロードしたファイルを使ってもかまいません）
4. 「次へ」を進めて「完了」。Web ポータルの設定は不要です。

Synology のサムネイル用フォルダ（`@eaDir`）やごみ箱（`#recycle`）は自動で読み飛ばします。

### QNAP（QTS / QuTS hero）

1. **写真フォルダの場所を調べる**
   QNAP では共有フォルダは `/share/フォルダ名` です（例：`/share/Multimedia`、`/share/Photos`）。[上の欄](#サーバーを入れる)に入れます。
2. **Container Station を入れる**
   入っていなければ「App Center」から入れます。
3. **アプリケーションを作る**
   Container Station →「アプリケーション」→「作成」。
   - アプリケーション名：`living-room-photos`
   - 上でできあがった設定を貼り付けます。
4. 「作成」を押します。

### そのほかの NAS（SSH で入れる）

SSH で NAS に入れる場合は、[上の欄](#サーバーを入れる)の下に出る `docker run` のコマンドを、NAS で実行するだけでも動かせます。

### サーバーを新しくするには

Docker アプリでイメージ `ghcr.io/ikedana08/living-room-photos-server:latest` を取り込み直し（「プル」「更新」など）、プロジェクトを再起動します。
索引とサムネイルは `living-room-photos-data` に残るので、読み込み直しにはなりません。

---

## Apple TV でつなぐ

1. App Store から **Living Room Photos** を入れて開きます。
2. 「ローカルネットワーク上のデバイスの検索」を求められたら「許可」を選びます。
3. NAS が自動で見つかり、写真が新しい順に並びます。

NAS が見つからないときは「アドレスを入力」を選び、NAS の IP アドレス（例：`192.168.1.20`）を入れます。
写真一覧の左上の「接続先」からも、あとでつなぎ先を変えられます。

---

## うまくいかないとき

| 症状 | 確認すること |
| --- | --- |
| 「NAS が見つかりません」 | Apple TV と NAS が同じネットワークか（ゲスト Wi-Fi は不可）。設定に `network_mode: host` があるか。だめなら「アドレスを入力」で NAS の IP アドレスを入れる |
| 自動で探すのも失敗し、IP アドレスでもつながらない | ブラウザで `http://NASのIPアドレス:8760/api/v1/info` が開けるか。開けなければサーバーが動いていません。Docker アプリでログを確認 |
| 見つかったのに写真が 0 枚 | 写真フォルダの場所（`volumes` の左側）が正しいか。Docker にそのフォルダを読む権限があるか |
| 写真を追加しても出てこない | 写真フォルダが別の機器の共有フォルダ（SMB / NFS）なら、`environment` に `WATCH_POLLING: "1"` を足す。最大 10 分待つと見直しで入ります |
| 撮影日がおかしい | 撮影日時の情報がない写真は、ファイルの更新日時で並びます。動画は `TZ` を確認 |
| 動画に砂時計が出たまま | テレビで再生できる形式に NAS 上で変換中です。長い動画は時間がかかります |
| 「ローカルネットワーク」を拒否してしまった | Apple TV の「設定 → プライバシーとセキュリティ → ローカルネットワーク」で Living Room Photos をオンにする |

### 外出先から見たいとき

サーバーにはログインの仕組みがありません。家の中のネットワークだけで使う前提です。
外から使いたい場合は、サーバーを直接インターネットに公開せず、NAS のリバースプロキシなどで **https とユーザー名・パスワード（Basic 認証）** を付けてください。
アプリの接続画面で、アドレス（`https://…`）とユーザー名・パスワードを入力すると、その経路でつなげます。

---

## お問い合わせ

不具合や質問は、[GitHub の Issues](https://github.com/ikedana08/living-room-photos-support/issues) にお寄せください（GitHub のアカウントが必要です）。
