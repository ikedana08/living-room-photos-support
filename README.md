# Living Room Photos

NAS にためた写真や動画を、Apple TV でリビングの大画面に映すアプリです。
写真は撮影日の新しい順に、月ごとに並びます。NAS に写真を入れると、数秒後にはテレビに出てきます。

テレビで見るには、NAS に無料の **Living Room Photos サーバー** を入れます。作業は 10 分ほどです。

- [必要なもの](#必要なもの)
- [サーバーを入れる](#サーバーを入れる)
  - [写真と動画のフォルダが分かれているとき](#写真と動画のフォルダが分かれているとき)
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

1. NAS の Docker アプリで「プロジェクト」（Compose）を新しく作る
2. 下の設定を貼り付ける
3. **写真フォルダの場所を 1 か所だけ**書き換えて、起動する

```yaml
services:
  living-room-photos:
    image: ghcr.io/ikedana08/living-room-photos-server:latest
    restart: unless-stopped
    network_mode: host
    environment:
      TZ: Asia/Tokyo
      # Apple TV に表示される名前。書かなければ NAS の名前になる。
      # SERVER_NAME: わが家の NAS
    volumes:
      # ↓ 左側を、写真・動画が入っている NAS のフォルダに書き換える
      - /volume1/Photos:/media/photos:ro
      # 写真と動画が別のフォルダにあるときなどは、同じ形の行を足す。
      # すべてのフォルダの中身が、撮影日順の 1 つの一覧にまとまる(右側の名前は重ならなければ何でもよい)
      # - /volume1/Videos:/media/videos:ro
      - living-room-photos-data:/data
volumes:
  living-room-photos-data:
```

この設定は [docker-compose.yml](docker-compose.yml) としてもダウンロードできます。

### 写真と動画のフォルダが分かれているとき

`volumes` に行を足します。フォルダがいくつあっても、中身は撮影日順の 1 つの一覧にまとまります。フォルダの中のフォルダも全部読み込みます。

```yaml
    volumes:
      - /volume1/Photos:/media/photos:ro
      - /volume1/Videos:/media/videos:ro
      - living-room-photos-data:/data
```

右側（`/media/…`）の名前は、ほかの行と重ならなければ何でもかまいません。

- `:ro` は「読み取り専用」の意味です。元の写真を守るために、消さないでください。
- `network_mode: host` は、Apple TV が NAS を自動で見つけるために必要です。

起動したら、パソコンのブラウザで `http://NASのIPアドレス:8760/api/v1/info` を開きます。
文字が表示され、`itemCount` の数が増えていけば動いています。
最初はすべての写真のサムネイルを作るので、枚数によっては数時間かかります。読み込みの途中でも、テレビで見始められます。

### UGREEN（UGOS Pro）

1. **写真フォルダの場所を調べる**
   ファイルマネージャーで写真が入っている共有フォルダを右クリック →「プロパティ」。
   場所が `/volume1/…` の形で表示されるので、控えておきます。
2. **Docker アプリを入れる**
   入っていなければ「App Center」から「Docker」を入れます。
3. **プロジェクトを作る**
   Docker →「プロジェクト」→「作成」。
   - プロジェクト名：`living-room-photos`
   - 保存先：どこでもかまいません（例：`/volume1/docker/living-room-photos`）
   - 「Compose 設定」に上の設定を貼り付け、`/volume1/Photos` を手順 1 で控えた場所に書き換えます。
4. 「今すぐデプロイ」（または「作成」→「起動」）を押します。

### Synology（DSM）

1. **写真フォルダの場所を調べる**
   File Station で写真の共有フォルダを右クリック →「プロパティ」。「場所」に `/volume1/…` と表示されます。
2. **Container Manager を入れる**
   入っていなければ「パッケージセンター」から入れます。
3. **プロジェクトを作る**
   Container Manager →「プロジェクト」→「作成」。
   - プロジェクト名：`living-room-photos`
   - パス：プロジェクト用のフォルダを選びます（例：`/docker/living-room-photos`。なければ File Station で作っておきます）
   - ソース：「docker-compose.yml を作成」を選び、上の設定を貼り付けます。`/volume1/Photos` を手順 1 の場所に書き換えます。
4. 「次へ」を進めて「完了」。Web ポータルの設定は不要です。

Synology のサムネイル用フォルダ（`@eaDir`）やごみ箱（`#recycle`）は自動で読み飛ばします。

### QNAP（QTS / QuTS hero）

1. **写真フォルダの場所を調べる**
   QNAP では共有フォルダは `/share/フォルダ名` です（例：`/share/Multimedia`、`/share/Photos`）。
2. **Container Station を入れる**
   入っていなければ「App Center」から入れます。
3. **アプリケーションを作る**
   Container Station →「アプリケーション」→「作成」。
   - アプリケーション名：`living-room-photos`
   - 上の設定を貼り付け、`/volume1/Photos` を `/share/…` の場所に書き換えます。
4. 「作成」を押します。

### そのほかの NAS（SSH で入れる）

SSH で NAS に入れる場合は、次の 1 行でも動かせます。`/volume1/Photos` を写真フォルダの場所に書き換えてください。

```bash
sudo docker run -d --name living-room-photos --restart unless-stopped --network host -e TZ=Asia/Tokyo -v /volume1/Photos:/media/photos:ro -v living-room-photos-data:/data ghcr.io/ikedana08/living-room-photos-server:latest
```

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
