// Derleme sırasında çalışır: TensorFlow.js + MobileNet dosyalarını www/ içine koyar,
// modeli indirip APK'ya gömer ve uygulama kimliğini "AtıkGözü AI" yapar.
import fs from 'node:fs';
import path from 'node:path';

const kopyala = (aday, hedef) => {
  const bulunan = aday.find(p => fs.existsSync(p));
  if (!bulunan) throw new Error('Bulunamadı: ' + aday.join(' | '));
  fs.copyFileSync(bulunan, hedef);
  console.log('kopyalandı', bulunan, '→', hedef, fs.statSync(hedef).size, 'bayt');
};
kopyala(['node_modules/@tensorflow/tfjs/dist/tf.min.js'], 'www/tf.min.js');
kopyala(['node_modules/@tensorflow-models/mobilenet/dist/mobilenet.min.js',
         'node_modules/@tensorflow-models/mobilenet/dist/mobilenet.js'], 'www/mobilenet.min.js');

// index.html'e betikleri ekle
const ix = 'www/index.html';
let html = fs.readFileSync(ix, 'utf8');
if (!html.includes('ai.js')) {
  html = html.replace('</body>', '<script src="tf.min.js"></script>\n<script src="mobilenet.min.js"></script>\n<script src="ai.js"></script>\n</body>');
  fs.writeFileSync(ix, html);
}
html = fs.readFileSync(ix, 'utf8').replace("'AtıkGözü Android · v1.0'", "'AtıkGözü AI · v2.0 · MobileNet'");
fs.writeFileSync(ix, html);

// uygulama kimliği: eski sürümün yanına ayrı kurulsun
const cfg = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
cfg.appId = 'com.atikgozu.ai';
cfg.appName = 'AtıkGözü AI';
fs.writeFileSync('capacitor.config.json', JSON.stringify(cfg, null, 2));
console.log('config', cfg);

// modeli indir (başarısız olursa uygulama ilk açılışta internetten indirir)
const BASE = 'https://tfhub.dev/google/tfjs-model/imagenet/mobilenet_v2_100_224/classification/3/default/1/';
try {
  const r = await fetch(BASE + 'model.json?tfjs-format=file');
  if (!r.ok) throw new Error('model.json ' + r.status);
  const j = await r.json();
  fs.mkdirSync('www/model', { recursive: true });
  fs.writeFileSync('www/model/model.json', JSON.stringify(j));
  let toplam = 0;
  for (const g of j.weightsManifest) for (const p of g.paths) {
    const s = await fetch(BASE + p + '?tfjs-format=file');
    if (!s.ok) throw new Error(p + ' ' + s.status);
    const buf = Buffer.from(await s.arrayBuffer());
    fs.writeFileSync(path.join('www/model', p), buf); toplam += buf.length;
  }
  console.log('model indirildi', toplam, 'bayt');
} catch (e) {
  fs.rmSync('www/model', { recursive: true, force: true });
  console.log('UYARI: model gömülemedi, uygulama internetten indirecek:', e.message);
}
