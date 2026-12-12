# Firebase 設定與 Firestore 安全規則說明文件

本專案已整合 **Firebase Firestore**（資料庫）與 **Firebase Authentication**（Google 帳號登入），支援前台免登入預購下單與 `/admin` 管理員排單控管。

---

## 一、 Firebase 設定架構

1. **專案連線設定檔（`firebase-applet-config.json`）**
   - 應用程式啟動時會讀取根目錄的 `firebase-applet-config.json`，並透過 `getFirestore(app, firebaseConfig.firestoreDatabaseId)` 明確指定資料庫執行個體。
   - 若您需要更換為其他 Firebase 專案，請更新 `firebase-applet-config.json` 並於 Firebase Console 啟用 **Authentication -> Sign-in method -> Google**，以及建立 Firestore 資料庫。

2. **管理員帳號設定（`ADMIN_EMAIL`）**
   - 前端設定檔位於 `src/config/admin.ts`，預設讀取環境變數 `VITE_ADMIN_EMAIL`（目前預設為 `yy1357911@gmail.com`）。
   - **重要安全提醒**：前端檢查僅用於介面顯示控制，真正的資料防護由 `firestore.rules` 執行。若您更改管理員 Email，請務必同步修改 `firestore.rules` 中的 `isAdmin()` 函式並重新部署規則。
   - 如需額外授權第二位管理員，亦可於 Firestore 建立 `/admins/{該使用者的UID}` 文件（欄位 `{ "email": "admin2@example.com" }`）。

---

## 二、 Firestore 資料集合設計

詳細 Schema 定義請參閱 `firebase-blueprint.json`：

1. **`/storeConfig/main`（公開商品與當批產能設定）**
   - 儲存 `isAcceptingOrders`（開放/暫停接單）、`batchMaxGrams`（預設 2,000g）、`batchUsedGrams`（已排單生肉重）、`currentBatchId`、`rawUsage`（四款品項每包耗用克數）、`shippingFee711`、`bankInfo` 與 `jkopayInfo`。
   - **讀取權限**：公開可讀（僅限 `main` 文件，禁止列舉集合）。
   - **寫入權限**：僅管理員可修改設定；一般訪客僅能在送出合法訂單的同一筆交易（Transaction）中，原子化遞增 `batchUsedGrams`。

2. **`/orders/{orderId}`（顧客預購訂單）**
   - 包含顧客姓名、手機、LINE 顯示名稱、取貨/付款方式、7-11 門市資訊、訂購明細、金額計算與製作狀態（`pending_payment` / `baking` / `ready_to_ship` / `completed` / `cancelled`）及 `manufactureDate`（製造日期）。
   - **PII 隱私隔離**：一般訪客**完全無法讀取或查詢**訂單集合，僅能建立新訂單；唯有通過驗證的管理員可讀取、列表查詢、更新狀態與刪除。

---

## 三、 Firestore 安全規則重點（`firestore.rules`）

- **預設全面拒絕**：最頂層 `match /{document=**} { allow read, write: if false; }`。
- **管理員雙重驗證**：`request.auth != null && request.auth.token.email_verified == true` 且符合指定管理員 Email 或 `/admins/{uid}`。
- **價格與折扣防竄改**：於規則層直接驗證 `totalPacks`、`subtotal == totalPacks * 80`、`comboDiscount == ((totalPacks - (totalPacks % 2)) / 2) * 10`、`shippingFee` 與 `totalAmount`，即使繞過前端直接呼叫 API 也無法竄改金額。
- **產能與庫存防超賣鎖**：建立訂單時驗證 `/storeConfig/main` 的 `isAcceptingOrders`、`rawUsage`、`stockCounts`、`shippingFee711` 與 `batchUsedGrams + totalRawGrams <= batchMaxGrams`；搭配 `guestAtomicConfigUpdate` 限制訪客僅能在寫入新訂單 ID 時單調遞增 `batchUsedGrams` 與扣減 `stockCounts`，不可超過 `batchMaxGrams` 上限。
- **7-11 與面交邏輯檢查**：規則驗證 `cash_on_pickup`（面交現場付現）僅能搭配 `makung_pickup`，而 `711_myship` 必須填寫 `store711Info`。

---

## 四、 規則靜態檢查與部署指令

本專案已設定 `@firebase/eslint-plugin-security-rules`（`eslint.config.mjs`）。每次修改 `firestore.rules` 後，請執行以下檢查：

```bash
# 1. 執行安全規則 ESLint 檢查
npx eslint firestore.rules

# 2. 若透過 Firebase CLI 部署至您的專案
firebase deploy --only firestore:rules
```

> 建議在公開分享給大量顧客使用前，再次檢視 `firestore.rules` 中的 `isAdmin()` Email 設定與各項欄位長度限制。
