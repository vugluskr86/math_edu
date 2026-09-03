# Media credits — «Золотое сечение в природе»

Сцена `src/puzzles/golden-ratio-nature.js` использует реальные изображения по внешним URL.
Они загружаются с `crossOrigin="anonymous"`, чтобы сохранялся экспорт canvas → GIF.

## Ракушка наутилуса

- File: `NautilusCutawayLogarithmicSpiral.jpg`
- Author: Chris 73
- Source: Wikimedia Commons
- License: CC BY-SA 3.0 / GFDL 1.3+
- Page: https://commons.wikimedia.org/wiki/File:NautilusCutawayLogarithmicSpiral.jpg
- Runtime image URL: https://upload.wikimedia.org/wikipedia/commons/0/08/NautilusCutawayLogarithmicSpiral.jpg

Для калибровки использована опубликованная на Commons визуальная аппроксимация того же кадра:

- File: `Nautilus Cutaway with Logarithmic Spiral.png`
- Author of overlay: Dicklyon
- Page: https://commons.wikimedia.org/wiki/File:Nautilus_Cutaway_with_Logarithmic_Spiral.png
- В описании указано: радиус подогнанной логарифмической спирали растёт примерно в `1.1923` раза за 1 радиан; автор отдельно отмечает, что это хорошая аппроксимация, но не точное совпадение.

## Ураган

- File: `GOES-16 Satellite image of the eye of Category 4 Hurricane Harvey.png`
- Author/source: National Oceanic and Atmospheric Administration (NOAA), GOES-16
- Date: 25 August 2017
- License: Public Domain (U.S. NOAA work)
- Page: https://commons.wikimedia.org/wiki/File:GOES-16_Satellite_image_of_the_eye_of_Category_4_Hurricane_Harvey.png
- Runtime image URL: https://upload.wikimedia.org/wikipedia/commons/c/ce/GOES-16_Satellite_image_of_the_eye_of_Category_4_Hurricane_Harvey.png

## Галактика

- File: `NGC 3982 galaxy hubble.jpg`
- Credit: NASA, ESA, and the Hubble Heritage Team (STScI/AURA); acknowledgment: A. Riess (STScI)
- Source: Hubble / Wikimedia Commons mirror
- License note on Commons: public domain in the U.S.; attribution/usage notes are listed on the file page
- Page: https://commons.wikimedia.org/wiki/File:NGC_3982_galaxy_hubble.jpg
- Runtime image URL: https://upload.wikimedia.org/wikipedia/commons/2/2d/NGC_3982_galaxy_hubble.jpg

## Methodological note

В геометрической фазе приложение строит конечную **спираль Фибоначчи** из четвертей окружностей внутри квадратов `34, 21, 13, 8, 5, 3, 2, 1, 1`.

На природных кадрах показывается отдельно откалиброванная **логарифмическая аппроксимация**. Ракушка, циклон и галактика не объявляются точными золотыми спиралями: коэффициент роста природного объекта должен определяться измерением, а не визуальным сходством.
