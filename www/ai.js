// AtıkGözü – gerçek görüntü tanıma (MobileNet v2, TensorFlow.js, telefonda çalışır)
// Model APK'nın içindeki www/model klasöründen yüklenir; yoksa internetten indirilir.
// Model bulunamazsa uygulama eski demo tanımaya geri döner.
(function () {
  const ESIK = 30; // %: bunun altındaki tahminlerde kesin öneri verilmez
  // ImageNet etiketlerinden atık türlerine eşleme (sıra önemli: elektronik önce)
  const ESLEME = [
    ['Pil', '🔋', 'Elektronik atık / pil', ['cellular telephone', 'ipod', 'remote control', 'mouse', 'computer keyboard', 'laptop', 'notebook computer', 'hand-held computer', 'modem', 'joystick', 'loudspeaker', 'monitor', 'screen', 'digital clock', 'digital watch', 'hard disc', 'power drill', 'hair drier', 'electric fan', 'torch', 'radio', 'cassette', 'television', 'printer', 'projector', 'iron', 'toaster', 'microwave'],
      'Elektronik atık ve piller asla çöpe atılmaz. Pil / e-atık toplama kutusuna götür.'],
    ['Cam', '🫙', 'Cam şişe / kavanoz', ['beer bottle', 'wine bottle', 'whiskey jug', 'beer glass', 'goblet', 'perfume', 'vase', 'beaker', 'red wine'],
      'Kapağını çıkar (metal kapak → gri kutu). Durulayıp yeşil cam kutusuna at.'],
    ['Plastik', '🧴', 'Plastik şişe / ambalaj', ['water bottle', 'pop bottle', 'soda bottle', 'plastic bag', 'water jug', 'pill bottle', 'lotion', 'sunscreen', 'soap dispenser', 'shower cap', 'bucket', 'pail', 'packet', 'tray'],
      'Boşalt ve ez. Kapağı da plastik kutuya at; kirliyse durula.'],
    ['Metal', '🥫', 'Metal kutu / ambalaj', ['milk can', 'can opener', 'tin', 'frying pan', 'wok', 'caldron', 'coffeepot', 'teapot', 'ladle', 'spatula', 'padlock', 'screw', 'nail', 'chain', 'hair spray'],
      'İçini boşalt, mümkünse ez. Gri metal kutusuna at.'],
    ['Kâğıt', '📦', 'Kâğıt / karton', ['carton', 'envelope', 'paper towel', 'toilet tissue', 'book jacket', 'comic book', 'notebook', 'menu', 'binder', 'crossword', 'packet', 'tissue', 'library', 'bookshop'],
      'Kuru ve temizse düzleştirip mavi kutuya at. Yağlı veya ıslaksa geri dönüşmez.'],
    ['Çöp', '🍌', 'Yemek / organik atık', ['banana', 'orange', 'lemon', 'granny smith', 'pizza', 'hotdog', 'cheeseburger', 'bagel', 'pretzel', 'broccoli', 'cucumber', 'mushroom', 'strawberry', 'pineapple', 'corn', 'french loaf', 'mashed potato', 'carbonara', 'guacamole', 'burrito', 'ice cream', 'potpie', 'trifle', 'plate', 'meat loaf', 'espresso', 'cup'],
      'Organik atık: varsa kompost kutusuna, yoksa genel atığa at.'],
  ];

  let model = null, durum = 'yok';
  const $ = i => document.getElementById(i);

  function yaz(m) {
    let e = $('aiDurum');
    if (!e) {
      const cam = $('cam'); if (!cam) return;
      e = document.createElement('div'); e.id = 'aiDurum'; e.className = 'note'; e.style.textAlign = 'center';
      cam.parentNode.insertBefore(e, cam.nextSibling);
    }
    e.textContent = m;
  }

  async function yukle() {
    if (model || durum === 'yukleniyor') return model;
    if (!window.mobilenet || !window.tf) { durum = 'yok'; yaz('ℹ️ Yapay zekâ modeli bu sürümde yok; demo tanıma kullanılıyor.'); return null; }
    durum = 'yukleniyor'; yaz('⏳ Yapay zekâ modeli yükleniyor…');
    try {
      try { model = await mobilenet.load({ version: 2, alpha: 1.0, modelUrl: 'model/model.json' }); }
      catch (e) { model = await mobilenet.load({ version: 2, alpha: 1.0 }); } // internetten
      durum = 'hazir'; yaz('✅ Yapay zekâ hazır (MobileNet, telefonda çalışıyor)');
    } catch (e) { durum = 'hata'; model = null; yaz('⚠️ Model yüklenemedi; demo tanıma kullanılıyor.'); }
    return model;
  }

  function esle(tahminler) {
    const puan = {};
    let enIyi = null;
    for (const t of tahminler) {
      const ad = t.className.toLowerCase();
      for (const [tur, ikon, trAd, anahtarlar, ipucu] of ESLEME) {
        if (anahtarlar.some(k => ad.includes(k))) {
          puan[tur] = (puan[tur] || 0) + t.probability;
          if (!enIyi || puan[tur] > puan[enIyi.tur]) enIyi = { tur, ikon, trAd, ipucu, etiket: t.className.split(',')[0] };
          break;
        }
      }
    }
    if (!enIyi) return null;
    return Object.assign(enIyi, { guven: Math.round(Math.min(1, puan[enIyi.tur]) * 100) });
  }

  // demo ekranındaki fonksiyonları kullanarak sonuç oluştur
  function sonucGoster(eslesme, tahminler) {
    const ilk = tahminler[0] ? `${tahminler[0].className.split(',')[0]} %${Math.round(tahminler[0].probability * 100)}` : '-';
    if (!eslesme || eslesme.guven < ESIK) {
      go('lowconf');
      $('lcConf').textContent = 'Güven düşük' + (eslesme ? ': %' + eslesme.guven : '');
      let m = $('lcModel');
      if (!m) { m = document.createElement('div'); m.id = 'lcModel'; m.className = 'note'; $('lcConf').parentNode.appendChild(m); }
      m.textContent = '🤖 Modelin gördüğü: ' + ilk + (eslesme ? '' : ' (bilinen bir atık türüyle eşleşmedi)');
      return;
    }
    // kural tablosu ve en yakın kutu için mevcut mantığı kullan
    window.__aiSonuc = { eslesme, ilk };
    demo(eslesme.tur === 'Plastik' ? 'pet' : eslesme.tur === 'Cam' ? 'glass' : eslesme.tur === 'Metal' ? 'can' : eslesme.tur === 'Kâğıt' ? 'box' : eslesme.tur === 'Pil' ? 'bat' : 'trash');
    const bekle = setInterval(() => {
      if (!$('result').classList.contains('on')) return;
      clearInterval(bekle);
      $('rIcon').textContent = eslesme.ikon;
      $('rName').textContent = eslesme.trAd;
      $('rConf').textContent = `Güven: %${eslesme.guven} · Model: ${eslesme.etiket}`;
      $('rBar').style.width = eslesme.guven + '%';
      $('rTip').textContent = eslesme.ipucu;
    }, 100);
    setTimeout(() => clearInterval(bekle), 5000);
  }

  const demoFoto = window.photo;
  window.photo = async function (inp) {
    const f = inp.files && inp.files[0]; if (!f) return;
    const m = await yukle();
    if (!m) return demoFoto(inp);
    const url = URL.createObjectURL(f);
    const cam = $('cam'), eski = cam.innerHTML;
    cam.innerHTML = '<img id="aiImg" src="' + url + '">';
    go('analyze');
    try {
      const img = $('aiImg') || Object.assign(new Image(), { src: url });
      if (!img.complete) await new Promise((r, j) => { img.onload = r; img.onerror = j; });
      const tahminler = await m.classify(img, 5);
      sonucGoster(esle(tahminler), tahminler);
    } catch (e) {
      toast('Tanıma hatası, demo sonuç gösteriliyor.'); demoFoto(inp); return;
    } finally {
      setTimeout(() => { cam.innerHTML = eski; inp.value = ''; }, 800);
    }
  };

  window.__aiEsle = esle; // test için
  setTimeout(yukle, 800);
})();
