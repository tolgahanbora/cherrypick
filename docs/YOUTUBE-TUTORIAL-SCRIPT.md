# Cherrypick — YouTube tutorial (detaylı, güncel)

**Sürüm:** `1.0.0-beta.1` (Aralık 2026)  
**Hedef süre:** 14–18 dakika (kısa kesim: ilk 3 dakika + bölüm başlıkları)  
**Kayıt:** `https://cherrypick.tolgahanbora.com/` veya `http://127.0.0.1:4173`  
**Dil:** Anlatım Türkçe veya İngilizce (aşağıdaki metin Türkçe; UI etiketleri uygulamadaki gibi İngilizce kalır)

## GPT / AI video aracı için not

- **Referans YouTube URL’si** stil/ritim içindir; ürünü onun yerine koyamazsınız.
- Bu dosyayı GPT’ye verip: *“Bölüm başlıkları, kart metinleri, chapter timestamps ve açıklama metnini bunlardan üret”* diyebilirsiniz.
- **Gerçek demo** (ekran kaydı + ses) sizde olmalı; MCP ve extension sahte üretilemez.

## Ön hazırlık (çekimden önce)

| Öğe | Ne yap |
| --- | --- |
| Tarayıcı | Chrome/Edge, temiz profil, bildirimler kapalı |
| Veri | Kendi ekran görüntünüz veya sentetik örnek layout’lar (gizli müşteri verisi yok) |
| Klasör | `~/cherrypick-backups` — en az bir `.cherrypick` export |
| Cursor | MCP config hazır (`CHERRYPICK_BACKUP_DIR` mutlak yol) |
| Extension | `extension/` unpacked veya zip; pin toolbar |
| Terminal | Font 16pt+, `npx -y cherrypick-mcp@1.0.0-beta.2` komutu kopyalı |

---

## Video meta (taslak)

**Başlık (TR):** Cherrypick ile görsel referans → AI kodlama | Ekran paylaşımı, Extension, MCP (Cursor)  
**Başlık (EN):** Visual references for AI coding — screen capture, browser extension & MCP | Cherrypick beta

**Açıklama (ilk 2 satır):**  
Cherrypick: tarayıcıda local-first referans panosu — bölge seç, not ekle, tasarım token’ları, karşılaştırma ve Cursor MCP.  
Canlı: https://cherrypick.tolgahanbora.com · Repo: https://github.com/tolgahanbora/cherrypick

**Chapter önerisi (timestamp’leri kayıttan sonra doldurun):**

1. Sorun ve çözüm  
2. Board: yükleme ve pick  
3. Ekran yakalama (extension’sız)  
4. Annotasyon ve design tokens  
5. Copy AI prompt ve PNG  
6. Projects (çoklu board)  
7. Compare (referans vs implementasyon)  
8. Browser extension  
9. MCP kurulum ve agent demo  
10. Local bridge (kısa) + sınırlar  
11. Kapanış

**Etiketler:** cherrypick, cursor mcp, visual design brief, screenshot annotator, ai coding, local first, design tokens

---

## Tam senaryo (anlatım + ekran)

### Bölüm 0 — Hook (0:00–0:45)

**Ekran:** Hızlı montaj — 3 farklı site ekran görüntüsü, ChatGPT/Cursor’a yapışan düz metin, “spacing yanlış” geri bildirimi.

**Anlatım:**  
“AI ile arayüz yaparken en çok şunu yapıyoruz: ekran görüntüsü atıyoruz ama model tam olarak *hangi* köşeyi, *hangi* spacing’i kastettiğimizi görmüyor. Cherrypick bunu çözüyor: ekrandan bölge seçiyorsunuz, yanına net talimat yazıyorsunuz, isterseniz Cursor’daki agent MCP ile bu panoyu okuyor — görüntüler cloud’a yüklenmeden, tarayıcınızda.”

**Ekran:** Ana sayfa → demo board veya **Start my board**.

---

### Bölüm 1 — Temel board (0:45–3:30)

**Ekran:**

1. **Start my board**  
2. Sürükle-bırak 2 referans PNG (veya clipboard paste).  
3. Bir kaynakta dikdörtgen sürükle → not: *“Match this hero spacing and type scale.”*  
4. İkinci kaynaktan başka bir pick → *“Use this card layout.”*  
5. Pick listesinde sıra ve numaralar.  
6. **Download PNG** — tek görselde referans + notlar.  
7. Kısaca **New board** / kalıcılık: IndexedDB, refresh sonrası duruyor.

**Anlatım:**  
“Pick = kaynak görsel üzerinde normalize edilmiş bir crop + sizin notunuz. Export PNG, tasarımcıya veya Slack’e gider; AI’ya da gidebilir ama bir sonraki bölümde daha yapılandırılmış yol var.”

---

### Bölüm 2 — Ekran paylaşımı / Capture screen (3:30–5:00)

**Ekran:** Editor’da **Capture screen** (veya eşdeğer kontrol) → tarayıcı `getDisplayMedia` diyaloğu → sekme/pencere seç → önizleme → kareyi board’a al.

**Anlatım:**  
“Extension kurmadan, destekleyen masaüstü tarayıcılarda doğrudan ekran veya sekme paylaşımından tek kare alıp kaynak olarak ekleyebilirsiniz. Canlı siteden veya Figma’dan anlık referans için ideal.”

**Not (dürüst):** Tam sayfa scroll yakalama yok; görünür alan.

---

### Bölüm 3 — Annotasyon (5:00–6:30)

**Ekran:** Bir pick’i aç → ok, şekil, serbest çizim, highlight, numaralı marker, metin → kaydet.

**Anlatım:**  
“Annotasyonlar vektör veri; görseli yok etmiyor. MCP’de `get_pick_annotations` ve `get_annotated_pick_image` ile agent’a yapılandırılmış + render edilmiş görsel gidebilir.”

---

### Bölüm 4 — Design tokens (6:30–7:45)

**Ekran:** Pick panelinde token’lar → median-cut palet, ölçüler → **Copy CSS** / JSON.

**Anlatım:**  
“Renkler tarayıcıda, lokal hesaplanıyor. Copy AI prompt’a token’ları dahil edebilirsiniz; MCP’de `get_pick_design_tokens` ve `get_board_design_tokens` var.”

---

### Bölüm 5 — Copy AI prompt & backup (7:45–9:00)

**Ekran:**

1. **Copy AI prompt** → Markdown’ı Cursor chat’e yapıştır (görseller metinde yok — bunu söyle).  
2. **Export backup** → `landing.cherrypick` dosyasını `~/cherrypick-backups` içine kaydet.

**Anlatım:**  
“Hızlı iş için prompt yeterli. Agent’ın crop PNG’lerini okuması için `.cherrypick` backup ve MCP şart. Metin prompt’ta görsel yok; görsel için backup, Download PNG veya MCP `get_pick_image`.”

---

### Bölüm 6 — Projects workspace (9:00–10:15)

**Ekran:** `/projects/` → yeni proje → iki board → header’dan board değiştir → kısaca export `.cherrypick-project`.

**Anlatım:**  
“Beta ile bir ürün için birden fazla board tutuyorsunuz. Eski tek pano verisi otomatik **My workspace → Main board**’a migrate oluyor.”

---

### Bölüm 7 — Compare (10:15–12:00)

**Ekran:** `/compare/` → reference + implementation yükle (mobile/tablet/desktop’tan bir viewport) → side by side / slider / pixel diff → **Copy review prompt** → `.cherrypick-compare` export.

**Anlatım:**  
“Implementasyonu referansla yan yana veya diff ile kontrol. Değişen piksel yüzdesi *tasarım skoru değil* — sadece RGB farkı. Hizalama dikkatli yapın; alignment UI hâlâ sınırlı.”

---

### Bölüm 8 — Browser extension (12:00–13:30)

**Ekran:**

1. `chrome://extensions` → Load unpacked → `extension/`.  
2. Gerçek bir HTTPS sayfası → **Cherrypick Capture** → **Capture region** → dikdörtgen → not → **Use capture**.  
3. Açık Cherrypick sekmesinde import onayı (`cherrypick.tolgahanbora.com` veya localhost).  
4. İsteğe bağlı: transfer fail → popup’ta PNG fallback.

**Anlatım:**  
“Extension sadece siz tıkladığınızda çalışır; `<all_urls>` yok. Production site bridge’i beta zip ile uyumlu. Store listesi henüz yayında değilse unpacked beta yolu README’de.”

---

### Bölüm 9 — MCP + Cursor (13:30–16:30)

**Ekran:**

1. `.cursor/mcp.json` (veya global) — README’deki JSON, `CHERRYPICK_BACKUP_DIR` mutlak yol.  
2. Cursor restart → MCP logs yeşil.  
3. Agent chat örneği (ekranda okunabilir):

   > Cherrypick panolarımı listele. `landing.cherrypick` içindeki ilk üç pick’in notlarını ve `get_pick_image` ile görsellerini kullanarak mevcut projede responsive bir landing section uygula.

4. Opsiyonel split screen: `list_boards` → `get_design_brief` → kod önerisi.

**Anlatım:**  
“Server read-only, stdio; stdout MCP için ayrılmış. Comparison backup’ları aynı klasörde — `list_comparisons`, `get_design_review_brief`. Project snapshot için local bridge veya `.cherrypick-project` — `list_projects`.”

**Sorun giderme (1 cümle):** Board bulunamıyorsa dosya adı `landing.cherrypick`, tam path değil.

---

### Bölüm 10 — Local bridge (kısa) (16:30–17:15)

**Ekran:** `local-bridge` terminal + web’de **Local MCP sync** pairing (veya sadece slayt metin).

**Anlatım:**  
“Deneysel: tarayıcıdan diske tek yönlü snapshot. HTTPS production’dan loopback bazen tarayıcı politikasıyla bloklanabilir; güvenilir yol manuel **Export backup**.”

---

### Bölüm 11 — Kapanış (17:15–18:00)

**Ekran:** Özet tablo (Board / Compare / Projects / Extension / MCP) + GitHub star CTA.

**Anlatım:**  
“Cherrypick MIT, local-first. Beta sınırları README’de. Star ve issue ile geri bildirim çok değerli.”

**Bitiş kartı metni:**  
cherrypick.tolgahanbora.com · github.com/tolgahanbora/cherrypick · Guides: `/guides/mcp-setup/`

---

## 60 saniyelik Shorts / Reels kesiti

`docs/DEMO-SCRIPT.md` akışı + tek cümle: “Extension, ekran paylaşımı ve MCP için tam video açıklamada.”

---

## Çekim teknik

- Çözünürlük: 1920×1080, 30 fps  
- İmleç vurgusu (Highlight Cursor vb.)  
- Zoom: pick çizerken %125  
- Terminal: `CHERRYPICK_BACKUP_DIR` ve MCP config’de path’i maskeleme (ör. `/Users/you/...`)

## Yayın sonrası siteye embed (isteğe bağlı)

Video URL’niz hazır olunca `guides/visual-references-for-cursor/` veya ana sayfa hero’suna:

```html
<iframe
  width="560"
  height="315"
  src="https://www.youtube.com/embed/VIDEO_ID"
  title="Cherrypick tutorial"
  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
  allowfullscreen
></iframe>
```

`VIDEO_ID` = `watch?v=` sonrası 11 karakter.

---

## Kim ne yapar?

| Görev | Sen | GPT / ben |
| --- | --- | --- |
| Ekran kaydı + ses | ✓ | — |
| Güncel özellik listesi + adım adım senaryo | — | ✓ (bu dosya) |
| Thumbnail metni, chapters, SEO açıklama | İncele | GPT veya ben üretebilir |
| Otomatik “AI video” (avatar) | İsteğe bağlı tanıtım only | Ürün demosu için önerilmez |

**Öneri:** Detaylı ana video **sen çek**, senaryo **bu dosya**; kısa tanıtım için GPT/avatar kullanılabilir.