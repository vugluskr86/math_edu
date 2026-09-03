/**
 * Небольшой слой для внешних изображений в задачах.
 *
 * Картинки загружаются лениво и с CORS, чтобы тот же canvas можно было
 * безопасно читать через getImageData() при экспорте GIF.
 */

/** Создаёт лениво загружаемый ресурс изображения. */
export function remoteImage(url) {
  let image = null;
  let promise = null;
  let error = null;

  return {
    url,
    get image() { return image; },
    get ready() { return !!image && image.complete && image.naturalWidth > 0; },
    get error() { return error; },

    prepare() {
      if (promise) return promise;
      if (typeof Image === 'undefined') {
        error = new Error('Image API недоступен');
        return Promise.reject(error);
      }

      promise = new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.referrerPolicy = 'no-referrer';
        img.decoding = 'async';
        img.onload = () => {
          image = img;
          resolve(img);
        };
        img.onerror = () => {
          error = new Error(`Не удалось загрузить изображение: ${url}`);
          promise = null; // разрешаем повторную попытку после восстановления сети
          reject(error);
        };
        img.src = url;
      });
      return promise;
    },
  };
}

function roundedRectPath(c, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + rr, y);
  c.lineTo(x + w - rr, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rr);
  c.lineTo(x + w, y + h - rr);
  c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  c.lineTo(x + rr, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rr);
  c.lineTo(x, y + rr);
  c.quadraticCurveTo(x, y, x + rr, y);
  c.closePath();
}

/** Обрезает контекст по скруглённой медиа-области (общий клип для фото и оверлеев). */
export function clipMediaArea(c, x, y, w, h, r) {
  roundedRectPath(c, x, y, w, h, r);
  c.clip();
}

/**
 * Возвращает точный source crop, который используется для object-fit: cover.
 *
 * Этот объект также нужен оверлеям: если спираль/метка калибруется в
 * координатах исходного изображения, она должна пройти через ТОТ ЖЕ crop,
 * иначе при focus/zoom неизбежно появляется сдвиг.
 */
export function getImageCoverLayout(image, x, y, w, h, {
  focusX = 0.5,
  focusY = 0.5,
  zoom = 1,
} = {}) {
  if (!image || !image.naturalWidth || !image.naturalHeight) return null;

  const iw = image.naturalWidth;
  const ih = image.naturalHeight;
  const scale = Math.max(w / iw, h / ih) * Math.max(1, zoom);
  const sw = w / scale;
  const sh = h / scale;
  const sx = Math.max(0, Math.min(iw - sw, iw * focusX - sw / 2));
  const sy = Math.max(0, Math.min(ih - sh, ih * focusY - sh / 2));

  return {
    iw, ih,
    sx, sy, sw, sh,
    x, y, w, h,
    sourceToDest: w / sw,
  };
}

/** Проецирует точку исходного изображения в координаты canvas. */
export function projectImagePoint(layout, sourceX, sourceY) {
  if (!layout) return null;
  return {
    x: layout.x + ((sourceX - layout.sx) / layout.sw) * layout.w,
    y: layout.y + ((sourceY - layout.sy) / layout.sh) * layout.h,
  };
}


/** Layout для object-fit: contain без обрезания исходного изображения. */
export function getImageContainLayout(image, x, y, w, h) {
  if (!image || !image.naturalWidth || !image.naturalHeight) return null;

  const iw = image.naturalWidth;
  const ih = image.naturalHeight;
  const scale = Math.min(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;

  return {
    iw, ih,
    sx: 0, sy: 0, sw: iw, sh: ih,
    x: dx, y: dy, w: dw, h: dh,
    sourceToDest: scale,
  };
}

/** Рисует изображение целиком (object-fit: contain). */
export function drawImageContain(c, image, x, y, w, h, {
  alpha = 1,
  radius = 24,
  background = '#0f172a',
} = {}) {
  if (!image || !image.naturalWidth || alpha <= 0) return false;
  const layout = getImageContainLayout(image, x, y, w, h);
  if (!layout) return false;

  c.save();
  c.globalAlpha = alpha;
  clipMediaArea(c, x, y, w, h, radius);
  c.fillStyle = background;
  c.fillRect(x, y, w, h);
  c.drawImage(image, layout.x, layout.y, layout.w, layout.h);
  c.restore();
  return true;
}

/**
 * Рисует изображение как CSS object-fit: cover с управляемой точкой фокуса.
 */
export function drawImageCover(c, image, x, y, w, h, {
  alpha = 1,
  focusX = 0.5,
  focusY = 0.5,
  zoom = 1,
  radius = 24,
} = {}) {
  if (!image || !image.naturalWidth || alpha <= 0) return false;

  const layout = getImageCoverLayout(image, x, y, w, h, { focusX, focusY, zoom });
  if (!layout) return false;

  c.save();
  c.globalAlpha = alpha;
  clipMediaArea(c, x, y, w, h, radius);
  c.drawImage(
    image,
    layout.sx, layout.sy, layout.sw, layout.sh,
    x, y, w, h,
  );
  c.restore();
  return true;
}

/** Рамка для медиа-области. */
export function mediaFrame(c, x, y, w, h, radius = 24) {
  c.save();
  roundedRectPath(c, x, y, w, h, radius);
  c.strokeStyle = '#cbd5e1';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}
