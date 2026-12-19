// =================================================================
// BLM230 BILGISAYAR MIMARISI DONEM PROJESI
// Hamming Code Simülatörü - Tam Entegrasyon Kodu
// =================================================================

// Küresel Durum Değişkenleri
let secilenBitUzunlugu = 8; // Varsayılan M değeri
let bellekVerisi = [];      // Bellekte saklanan parite bitli dizi (Yapay hata bunun üzerinde yapılacak)
let orijinalGirilenVeri = []; // Kullanıcının input alanına yazdığı saf veri

/**
 * 1. ADIM: Veri uzunluğuna (M) göre kaç tane parite biti (K) gerektiğini bulma.
 * Formül: 2^K >= M + K + 1
 */
function pariteBitSayisiHesapla(m) {
    let k = 0;
    while (Math.pow(2, k) < (m + k + 1)) {
        k++;
    }
    return k;
}

/**
 * 2. ADIM: Saf veriyi alıp Hamming Code haline getirme (f fonksiyonu)
 */
function hammingKodla(veriBitleri) {
    let m = veriBitleri.length;
    let k = pariteBitSayisiHesapla(m);
    let toplamUzunluk = m + k;
    
    let sonucKodu = new Array(toplamUzunluk + 1).fill(0); // 1-tabanlı dizilim
    
    // Veri bitlerini parite konumları dışındaki yerlere yerleştir
    let veriSayaci = 0;
    for (let i = 1; i <= toplamUzunluk; i++) {
        if (Number.isInteger(Math.log2(i))) {
            sonucKodu[i] = 0; // Geçici parite yeri
        } else {
            sonucKodu[i] = veriBitleri[veriSayaci];
            veriSayaci++;
        }
    }
    
    // Parite bitlerini hesapla (XOR)
    for (let i = 0; i < k; i++) {
        let pariteKonumu = Math.pow(2, i);
        let xorSonucu = 0;
        
        for (let j = 1; j <= toplamUzunluk; j++) {
            if ((Math.floor(j / pariteKonumu) % 2) === 1) {
                if (j !== pariteKonumu) {
                    xorSonucu = xorSonucu ^ sonucKodu[j];
                }
            }
        }
        sonucKodu[pariteKonumu] = xorSonucu;
    }
    
    return sonucKodu.slice(1); // 0. indeksi atıp dönüyoruz
}

/**
 * 3. ADIM: Sendrom Kelimesini hesaplama (Compare bloğu)
 */
function sendromHesapla(okunanBellekVerisi, m) {
    let k = pariteBitSayisiHesapla(m);
    let toplamUzunluk = m + k;
    
    let bitler = [0, ...okunanBellekVerisi];
    let sendromDizisi = [];
    
    for (let i = 0; i < k; i++) {
        let pariteKonumu = Math.pow(2, i);
        let xorSonucu = 0;
        
        for (let j = 1; j <= toplamUzunluk; j++) {
            if ((Math.floor(j / pariteKonumu) % 2) === 1) {
                xorSonucu = xorSonucu ^ bitler[j];
            }
        }
        sendromDizisi.unshift(xorSonucu); // Binary sıra için başa ekle
    }
    
    return sendromDizisi.join("");
}

/**
 * 4. ADIM: Hata Düzeltici (Corrector bloğu) ve Çıkış Üretimi
 */
function hatayiDuzeltVeOku(okunanBellekVerisi, m) {
    let sendromString = sendromHesapla(okunanBellekVerisi, m);
    let hataliIndis = parseInt(sendromString, 2); 
    
    let duzeltilmisBellek = [...okunanBellekVerisi];
    let hataSinyali = 0;
    
    if (hataliIndis !== 0 && hataliIndis <= okunanBellekVerisi.length) {
        hataSinyali = 1;
        // Bit düzeltme (0 -> 1, 1 -> 0)
        duzeltilmisBellek[hataliIndis - 1] = duzeltilmisBellek[hataliIndis - 1] === 1 ? 0 : 1;
    }
    
    // Temiz veriyi söküp alma (Data Out)
    let temizVeriOut = [];
    let toplamUzunluk = m + pariteBitSayisiHesapla(m);
    
    for (let i = 1; i <= toplamUzunluk; i++) {
        if (!Number.isInteger(Math.log2(i))) {
            temizVeriOut.push(duzeltilmisBellek[i - 1]);
        }
    }
    
    return {
        sendrom: sendromString,
        hataliKonum: hataliIndis,
        hataSinyali: hataSinyali,
        temizVeri: temizVeriOut
    };
}

// =================================================================
// ARAYÜZ (DOM) KONTROL FONKSİYONLARI
// =================================================================

// Kullanıcı 8, 16 veya 32 bit butonlarına tıkladığında çalışır
function setBitUzunlugu(bitUzm) {
    secilenBitUzunlugu = bitUzm;
    
    // Butonların aktiflik durumunu görsel olarak güncelle
    let butonlar = document.querySelectorAll('.btn-bit');
    butonlar.forEach(btn => btn.classList.remove('active'));
    
    // Tıklanan butona active class'ı ekle
    event.target.classList.add('active');
    
    // Input alanının maksimum karakter sınırını ayarla ve temizle
    let inputAlan = document.getElementById('dataInput');
    inputAlan.maxLength = bitUzm;
    inputAlan.placeholder = `Örn: ${"1".repeat(bitUzm)}`;
    inputAlan.value = "";
    
    sistemiSifirla();
}

// Sistemi başlangıç haline getiren yardımcı fonksiyon
function sistemiSifirla() {
    document.getElementById('memoryGrid').innerHTML = "";
    document.getElementById('lblDataIn').innerText = "-";
    document.getElementById('lblSendrom').innerText = "-";
    document.getElementById('lblHataDurumu').innerText = "-";
    document.getElementById('lblDataOut').innerText = "-";
    
    let led = document.getElementById('lblErrorSignal');
    led.innerText = "0";
    led.classList.remove('error');
    
    bellekVerisi = [];
    orijinalGirilenVeri = [];
}

// "Belleğe Yaz" butonuna tıklandığında girdiyi doğrulayıp çalışır
function veriyiSistemeYukle() {
    let inputVal = document.getElementById('dataInput').value.trim();
    let errorSpan = document.getElementById('inputError');
    errorSpan.innerText = "";
    
    // Giriş kontrolü: Sadece 0 ve 1'lerden mi oluşuyor ve uzunluğu doğru mu?
    if (inputVal.length !== secilenBitUzunlugu) {
        errorSpan.innerText = `Lütfen tam olarak ${secilenBitUzunlugu} bit uzunluğunda bir veri girin!`;
        return;
    }
    
    if (!/^[01]+$/.test(inputVal)) {
        errorSpan.innerText = "Veri sadece '0' ve '1' karakterlerinden oluşmalıdır!";
        return;
    }
    
    // String veriyi sayı dizisine çevir
    orijinalGirilenVeri = inputVal.split('').map(Number);
    document.getElementById('lblDataIn').innerText = orijinalGirilenVeri.join('');
    
    // Hamming kodunu hesapla ve belleğe aktar
    bellekVerisi = hammingKodla(orijinalGirilenVeri);
    
    // Bellek hücrelerini ekrana çiz ve sistemi güncelle
    bellekGridiniCiz();
    sistemAkisiniGuncelle();
}

// Bellekteki bitleri tıklanabilir kutular halinde ekrana basar
function bellekGridiniCiz() {
    let gridContainer = document.getElementById('memoryGrid');
    gridContainer.innerHTML = ""; // İçini temizle
    
    for (let i = 0; i < bellekVerisi.length; i++) {
        let bitNumarasi = i + 1; // 1-tabanlı konumu
        let kutu = document.createElement('div');
        kutusınıfları = ['bit-box'];
        
        // Parite biti mi yoksa normal veri biti mi kontrolü (Görsel renklendirme için)
        if (Number.isInteger(Math.log2(bitNumarasi))) {
            kutu.classList.add('parity-bit');
        } else {
            kutu.classList.add('data-bit');
        }
        
        kutu.innerHTML = `
            <span class="bit-value" id="bitVal-${i}">${bellekVerisi[i]}</span>
            <span class="bit-index">${bitNumarasi}. Bit</span>
        `;
        
        // Yapay Hata Enjekte Etme Etkinliği (Tıklama olayı)
        kutu.addEventListener('click', function() {
            // Biti tersine çevir (Yapay hata oluştur)
            bellekVerisi[i] = bellekVerisi[i] === 1 ? 0 : 1;
            document.getElementById(`bitVal-${i}`).innerText = bellekVerisi[i];
            
            // Görsel olarak bozulduğunu belirtmek için kırmızı class ekle/çıkar
            this.classList.toggle('corrupted');
            
            // Her tıklamada donanım bloklarını ve çıktıları yeniden hesapla
            sistemAkisiniGuncelle();
        });
        
        gridContainer.appendChild(kutu);
    }
}

// Compare ve Corrector süreçlerini tetikleyip sonuçları ekrana basan ana fonksiyon
function sistemAkisiniGuncelle() {
    if (bellekVerisi.length === 0) return;
    
    // Arka plandaki donanım fonksiyonumuzu çalıştırıyoruz
    let sonuc = hatayiDuzeltVeOku(bellekVerisi, secilenBitUzunlugu);
    
    // Sonuçları ekrana yansıtma
    document.getElementById('lblSendrom').innerText = sonuc.sendrom;
    
    let led = document.getElementById('lblErrorSignal');
    led.innerText = sonuc.hataSinyali;
    
    if (sonuc.hataSinyali === 1) {
        led.classList.add('error');
        document.getElementById('lblHataDurumu').innerHTML = `<span style="color:#e74c3c; font-weight:bold;">Hata Tespit Edildi! ${sonuc.hataliKonum}. bit bozulmuş.</span>`;
    } else {
        led.classList.remove('error');
        document.getElementById('lblHataDurumu').innerHTML = `<span style="color:#2ecc71; font-weight:bold;">Veri Temiz / Hata Yok</span>`;
    }
    
    document.getElementById('lblDataOut').innerText = sonuc.temizVeri.join('');
}