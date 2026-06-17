/* ===== 导航系统 ===== */
CLUI.initNav({});

/* ===== 点阵画布 ===== */
CLUI.initDotCanvas({ excludeSelector: '.wd-hero-img, .wd-showcase-img, .wd-gallery-img, .wd-nav-card, button, a' });

/* ===== 动态加载作品内容 ===== */
(function () {
  var params = new URLSearchParams(window.location.search);
  var cat = params.get('c') || 'skincare';
  var idx = params.get('i') || '1';

  var data = window.__WORKS_DATA__ || {};
  var item = data[cat] && data[cat][idx] ? data[cat][idx] : data['skincare']['1'];

  function renderContent() {
    document.getElementById('workCat').textContent = item.cat;
    document.getElementById('workTitle').textContent = item.title;
    document.getElementById('workSubtitle').textContent = item.subtitle;
    document.getElementById('detailText').innerHTML = item.text;
    var heroImg = document.getElementById('heroImg');
    if (heroImg && item.heroImg) {
      heroImg.innerHTML = '<img src="' + item.heroImg + '" alt="' + item.title + '" style="width:100%;height:100%;object-fit:cover;display:block;border-radius:inherit;">';
    }

    var showcaseImg = document.getElementById('showcaseImg');
    if (showcaseImg && item.showcaseImg) {
      showcaseImg.innerHTML = '<img src="' + item.showcaseImg + '" alt="' + item.title + '" style="width:100%;height:100%;object-fit:cover;display:block;border-radius:inherit;">';
    }

    if (item.gallery) {
      for (var g = 0; g < 3; g++) {
        var gImg = document.getElementById('galleryImg' + (g + 1));
        if (gImg && item.gallery[g]) {
          gImg.innerHTML = '<img src="' + item.gallery[g].src + '" alt="' + item.gallery[g].label + '" style="width:100%;height:100%;object-fit:cover;display:block;">';
        }
        var gTag = document.getElementById('galleryTag' + (g + 1));
        if (gTag && item.gallery[g]) {
          gTag.textContent = item.gallery[g].label;
        }
      }
    }

    var tagsEl = document.getElementById('metaTags');
    tagsEl.innerHTML = '';
    item.tags.forEach(function (t) {
      var span = document.createElement('span');
      span.textContent = t;
      tagsEl.appendChild(span);
    });

    document.title = item.title + ' - CAILUYING';

    var nav = window.__WORKS_NAV__ || { order: ['skincare', 'threec'], counts: { skincare: 4, threec: 4 } };
    var catOrder = nav.order;
    var catItems = nav.counts;

    /* 下一个作品 */
    var nextIdx = parseInt(idx) + 1;
    var nextCat = cat;
    if (nextIdx > catItems[cat]) {
      var catIdx = catOrder.indexOf(cat);
      nextCat = catOrder[(catIdx + 1) % catOrder.length];
      nextIdx = 1;
    }
    var nextItem = data[nextCat] && data[nextCat][nextIdx] ? data[nextCat][nextIdx] : null;
    document.getElementById('nextWork').href = 'work-detail.html?c=' + nextCat + '&i=' + nextIdx;
    var nextTitleEl = document.getElementById('nextTitle');
    if (nextTitleEl && nextItem) {
      nextTitleEl.textContent = nextItem.title;
    }

    /* 上一个作品 */
    var prevIdx = parseInt(idx) - 1;
    var prevCat = cat;
    if (prevIdx < 1) {
      var pCatIdx = catOrder.indexOf(cat);
      prevCat = catOrder[(pCatIdx + 1) % catOrder.length];
      prevIdx = catItems[prevCat];
    }
    var prevItem = data[prevCat] && data[prevCat][prevIdx] ? data[prevCat][prevIdx] : null;
    var prevUrl = 'work-detail.html?c=' + prevCat + '&i=' + prevIdx;
    document.getElementById('prevWork').href = prevUrl;
    document.getElementById('prevWorkTop').href = prevUrl;
    var prevTitleEl = document.getElementById('prevTitle');
    if (prevTitleEl && prevItem) {
      prevTitleEl.textContent = prevItem.title;
    }
    var prevLabelTop = document.getElementById('prevLabelTop');
    if (prevLabelTop && prevItem) {
      prevLabelTop.textContent = prevItem.title;
    }
  }

  renderContent();
})();
