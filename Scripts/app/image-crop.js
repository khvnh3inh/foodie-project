// Foodie – Scripts/app/image-crop.js
// Hộp thoại cắt ảnh: kéo ảnh để canh vị trí, lăn chuột / kéo thanh trượt để phóng to.
// openImageCropper(file, opts) → Promise<string|null>
//   Trả về base64 JPEG (không kèm tiền tố "data:") hoặc null nếu người dùng hủy.
//   opts: { shape: 'circle'|'rect', outWidth, outHeight, stageWidth, title, quality }
// Phụ thuộc: escapeHtml (utils.js). Lớp CSS .crop-* nằm trong 06-pages.css.

        function openImageCropper(file, opts) {
            opts = opts || {};
            const outW = Number(opts.outWidth) || 512;
            const outH = Number(opts.outHeight) || 512;
            const quality = Number(opts.quality) || 0.9;
            const circle = opts.shape === 'circle';
            const title = opts.title || 'Cắt ảnh';
            const stageW = Math.round(Math.max(200, Math.min(Number(opts.stageWidth) || 320, window.innerWidth - 72)));
            const stageH = Math.round(stageW * outH / outW);

            return new Promise(function (resolve, reject) {
                const objectUrl = URL.createObjectURL(file);
                const img = new Image();

                img.onerror = function () {
                    URL.revokeObjectURL(objectUrl);
                    reject(new Error('Không đọc được ảnh này. Hãy thử ảnh khác.'));
                };

                img.onload = function () {
                    const iw = img.naturalWidth;
                    const ih = img.naturalHeight;
                    if (!iw || !ih) {
                        URL.revokeObjectURL(objectUrl);
                        reject(new Error('Không đọc được ảnh này. Hãy thử ảnh khác.'));
                        return;
                    }

                    const overlay = document.createElement('div');
                    overlay.className = 'crop-overlay';
                    overlay.innerHTML =
                        '<div class="crop-dialog" role="dialog" aria-modal="true" aria-label="' + escapeHtml(title) + '">' +
                        '<div class="crop-title">' + escapeHtml(title) + '</div>' +
                        '<div class="crop-stage' + (circle ? ' crop-circle' : '') + '" tabindex="0" style="width:' + stageW + 'px;height:' + stageH + 'px;">' +
                        '<img class="crop-img" alt="" draggable="false" />' +
                        '<div class="crop-mask"></div>' +
                        '</div>' +
                        '<div class="crop-zoom"><span aria-hidden="true">−</span>' +
                        '<input type="range" class="crop-range" min="100" max="400" step="1" value="100" aria-label="Phóng to" />' +
                        '<span aria-hidden="true">＋</span></div>' +
                        '<div class="crop-hint">Kéo ảnh để canh vị trí · lăn chuột hoặc kéo thanh trượt để phóng to</div>' +
                        '<div class="crop-actions">' +
                        '<button type="button" class="btn-cancel crop-cancel">Hủy</button>' +
                        '<button type="button" class="btn-submit crop-apply">Áp dụng</button>' +
                        '</div></div>';

                    const stage = overlay.querySelector('.crop-stage');
                    const imgEl = overlay.querySelector('.crop-img');
                    const range = overlay.querySelector('.crop-range');

                    // Trạng thái: ảnh phóng s lần, góc trên-trái của ảnh nằm tại (tx, ty) trong khung.
                    const minS = Math.max(stageW / iw, stageH / ih);   // nhỏ nhất vẫn phủ kín khung
                    let s = minS;
                    let tx = (stageW - iw * s) / 2;
                    let ty = (stageH - ih * s) / 2;

                    imgEl.src = objectUrl;
                    imgEl.style.width = iw + 'px';
                    imgEl.style.height = ih + 'px';

                    function clamp() {
                        tx = Math.min(0, Math.max(stageW - iw * s, tx));
                        ty = Math.min(0, Math.max(stageH - ih * s, ty));
                    }
                    function paint() {
                        imgEl.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
                    }
                    // Phóng theo hệ số z (1–4 lần mức nhỏ nhất), giữ nguyên điểm ảnh đang nằm tại (cx, cy).
                    function setZoom(z, cx, cy) {
                        const ix = (cx - tx) / s;
                        const iy = (cy - ty) / s;
                        s = minS * z;
                        tx = cx - ix * s;
                        ty = cy - iy * s;
                        clamp();
                        paint();
                    }
                    paint();

                    range.addEventListener('input', function () {
                        setZoom(Number(range.value) / 100, stageW / 2, stageH / 2);
                    });

                    stage.addEventListener('wheel', function (e) {
                        e.preventDefault();
                        const cur = s / minS;
                        const next = Math.min(4, Math.max(1, cur * (e.deltaY < 0 ? 1.08 : 1 / 1.08)));
                        range.value = String(Math.round(next * 100));
                        const r = stage.getBoundingClientRect();
                        setZoom(next, e.clientX - r.left, e.clientY - r.top);
                    }, { passive: false });

                    let drag = null;
                    stage.addEventListener('pointerdown', function (e) {
                        if (e.button !== undefined && e.button !== 0) return;
                        drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty };
                        if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
                        stage.classList.add('dragging');
                        e.preventDefault();
                    });
                    stage.addEventListener('pointermove', function (e) {
                        if (!drag) return;
                        tx = drag.tx + (e.clientX - drag.x);
                        ty = drag.ty + (e.clientY - drag.y);
                        clamp();
                        paint();
                    });
                    function endDrag() { drag = null; stage.classList.remove('dragging'); }
                    stage.addEventListener('pointerup', endDrag);
                    stage.addEventListener('pointercancel', endDrag);

                    // Bàn phím: phím mũi tên dịch ảnh 10px.
                    stage.addEventListener('keydown', function (e) {
                        const step = 10;
                        if (e.key === 'ArrowLeft') tx += step;
                        else if (e.key === 'ArrowRight') tx -= step;
                        else if (e.key === 'ArrowUp') ty += step;
                        else if (e.key === 'ArrowDown') ty -= step;
                        else return;
                        e.preventDefault();
                        clamp();
                        paint();
                    });

                    let finished = false;
                    function finish(result, error) {
                        if (finished) return;
                        finished = true;
                        document.removeEventListener('keydown', onKey, true);
                        overlay.remove();
                        URL.revokeObjectURL(objectUrl);
                        if (error) reject(error); else resolve(result);
                    }
                    function onKey(e) {
                        if (e.key === 'Escape') { e.stopPropagation(); finish(null); }
                    }
                    document.addEventListener('keydown', onKey, true);

                    overlay.addEventListener('mousedown', function (e) {
                        if (e.target === overlay) finish(null);   // bấm ra ngoài hộp thoại = hủy
                    });
                    overlay.querySelector('.crop-cancel').addEventListener('click', function () { finish(null); });
                    overlay.querySelector('.crop-apply').addEventListener('click', function () {
                        try {
                            const canvas = document.createElement('canvas');
                            canvas.width = outW;
                            canvas.height = outH;
                            const ctx = canvas.getContext('2d');
                            ctx.fillStyle = '#ffffff';   // PNG trong suốt → nền trắng khi chuyển JPEG
                            ctx.fillRect(0, 0, outW, outH);
                            ctx.imageSmoothingQuality = 'high';
                            // Vùng ảnh gốc đang nằm trong khung.
                            const sx = Math.max(0, -tx / s);
                            const sy = Math.max(0, -ty / s);
                            const sw = Math.min(iw - sx, stageW / s);
                            const sh = Math.min(ih - sy, stageH / s);
                            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
                            finish(canvas.toDataURL('image/jpeg', quality).split(',')[1]);
                        } catch (e) {
                            finish(null, e);
                        }
                    });

                    document.body.appendChild(overlay);
                    range.focus();
                };

                img.src = objectUrl;
            });
        }
